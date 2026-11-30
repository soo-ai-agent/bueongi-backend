package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.RegionTypeCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotOrigin
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotOriginCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotRefreshRecord
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotSource
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotWriter
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotCoordKey
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotUploadRecord
import io.soo.bueongi.support.util.KOREA_MAX_LAT
import io.soo.bueongi.support.util.KOREA_MAX_LNG
import io.soo.bueongi.support.util.KOREA_MIN_LAT
import io.soo.bueongi.support.util.KOREA_MIN_LNG
import jakarta.persistence.EntityManager
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Repository
import org.springframework.transaction.support.TransactionTemplate
import java.time.Clock
import java.util.Optional

// 안심시설을 PostGIS 에 둔다. 거리 판정은 geography(구면, 미터)라 위도에 따라 칸 크기가 달라지는 문제가 없다.
// 읽기와 쓰기는 JPA 로 한다. 공간 조회만 PostGIS 함수가 필요해 SafetySpotRepository 의 네이티브 SQL 이다.
@Repository
class PostgisSafetySpotStore(
    private val repository: SafetySpotRepository,
    private val uploadRecords: SafetySpotUploadRecordRepository,
    private val entityManager: EntityManager,
    private val transactions: TransactionTemplate,
    private val clock: Clock,
) : SafetySpotSource, SafetySpotWriter {
    private val log: Logger = LoggerFactory.getLogger(PostgisSafetySpotStore::class.java)

    override fun findWithinRadius(types: List<SafetySpotType>, center: GeoPoint, radiusMeters: Double): List<SafetySpotPoint> {
        if (radiusMeters <= 0) {
            return emptyList()
        }
        return findNear(types, pointWkt(center), radiusMeters)
    }

    override fun findTypesNear(points: List<GeoPoint>, radiusMeters: Double): Set<SafetySpotType> {
        if (points.isEmpty()) {
            return emptySet()
        }
        val coords: String = points.joinToString(",") { "(${it.lng} ${it.lat})" }
        val typeCodes: List<String> = repository.findTypesNear("SRID=4326;MULTIPOINT($coords)", radiusMeters)
        // 지금 코드가 모르는 종류(옛 데이터)는 뺀다.
        return typeCodes.mapNotNull { SafetySpotType.ofCode(it) }.toSet()
    }

    override fun findAlongPath(types: List<SafetySpotType>, path: List<GeoPoint>, withinMeters: Double): List<SafetySpotPoint> {
        if (path.isEmpty() || withinMeters <= 0) {
            return emptyList()
        }
        return findNear(types, pathWkt(path), withinMeters)
    }

    override fun findByRegion(type: SafetySpotType, regionCode: String): List<SafetySpotPoint> {
        return repository.findByRegion(type, regionCode)
    }

    override fun findNearestWithRegion(type: SafetySpotType, center: GeoPoint, maxMeters: Double): SafetySpotPoint? {
        return repository.findNearestWithRegion(type.code, pointWkt(center), maxMeters)
    }

    override fun countByOrigin(type: SafetySpotType): SafetySpotOriginCount {
        return SafetySpotOriginCount(
            fileCount = repository.countByTypeAndOrigin(type, SafetySpotOrigin.UPLOAD),
            apiCount = repository.countByTypeAndOrigin(type, SafetySpotOrigin.API),
        )
    }

    override fun countByRegion(): List<RegionTypeCount> {
        return repository.countByRegion(SafetySpotOrigin.API, KOREA_MIN_LAT, KOREA_MAX_LAT, KOREA_MIN_LNG, KOREA_MAX_LNG)
    }

    // 한 번도 업로드하지 않은 종류는 null 이다.
    override fun findLastUpload(type: SafetySpotType): SafetySpotRefreshRecord? {
        val found: Optional<SafetySpotUploadRecord> = uploadRecords.findById(type.code)
        if (found.isEmpty) {
            return null
        }
        val record: SafetySpotUploadRecord = found.get()
        return SafetySpotRefreshRecord(savedAtMs = record.uploadedAt.toEpochMilli(), replacedCount = record.rowCount)
    }

    override fun replaceUpload(type: SafetySpotType, points: List<SafetySpotPoint>) {
        val regionCodes: Set<String> = regionCodesOf(points)
        transactions.executeWithoutResult {
            repository.deleteByTypeAndOrigin(type, SafetySpotOrigin.UPLOAD)
            // 업로드에 든 지역은 외부 API 로 받은 행을 쓰지 않는다 — 같은 시설을 좌표만 조금 달리 두 번 세지 않게.
            if (regionCodes.isNotEmpty()) {
                repository.deleteByTypeAndOriginAndApiScopeIn(type, SafetySpotOrigin.API, regionCodes)
            }
            insertNew(type, points, SafetySpotOrigin.UPLOAD, apiScope = null)
            uploadRecords.save(SafetySpotUploadRecord(typeCode = type.code, rowCount = points.size, uploadedAt = clock.instant()))
        }
        log.info("안심시설 업로드 교체: type={}, count={}", type.code, points.size)
    }

    override fun appendNew(type: SafetySpotType, scope: String, points: List<SafetySpotPoint>): Int {
        var appended: Int = 0
        transactions.executeWithoutResult {
            appended = insertNew(type, points, SafetySpotOrigin.API, apiScope = scope)
        }
        log.info("안심시설 API 추가: type={}, scope={}, received={}, appended={}", type.code, scope, points.size, appended)
        return appended
    }

    private fun regionCodesOf(points: List<SafetySpotPoint>): Set<String> {
        val regionCodes: LinkedHashSet<String> = LinkedHashSet()
        for (point in points) {
            if (point.regionCode != null) {
                regionCodes.add(point.regionCode)
            }
        }
        return regionCodes
    }

    private fun findNear(types: List<SafetySpotType>, wkt: String, meters: Double): List<SafetySpotPoint> {
        if (types.isEmpty()) {
            return emptyList()
        }
        val typeCodes: List<String> = types.map { it.code }
        val found: List<SafetySpotPoint> = repository.findNear(typeCodes, wkt, meters)
        return found.sortedBy { types.indexOf(it.type) }
    }

    // 같은 종류에 같은 좌표(소수 5자리)가 이미 있으면 넣지 않는다. 넣은 수를 돌려준다.
    // apiScope 는 외부 API 로 받은 범위다. 업로드 행은 null 이다.
    // 1,000개마다 DB 로 보내고 JPA 가 쥔 엔티티를 비운다. 수십만 개를 쥐고 있으면 메모리와 변경 검사 비용이 커진다.
    private fun insertNew(type: SafetySpotType, points: List<SafetySpotPoint>, origin: SafetySpotOrigin, apiScope: String?): Int {
        var inserted: Int = 0
        for (chunk in points.chunked(INSERT_BATCH_SIZE)) {
            val newPoints: List<SafetySpotPoint> = withoutTakenCoords(type, chunk)
            for (point in newPoints) {
                entityManager.persist(point.copy(origin = origin, apiScope = apiScope))
            }
            entityManager.flush()
            entityManager.clear()
            inserted += newPoints.size
        }
        return inserted
    }

    // DB 에 이미 있는 좌표와, 묶음 안에서 앞 시설과 겹치는 좌표를 뺀다.
    // 앞 묶음은 이미 DB 로 보냈으므로(flush) 묶음 사이의 겹침도 DB 조회에서 걸린다.
    private fun withoutTakenCoords(type: SafetySpotType, chunk: List<SafetySpotPoint>): List<SafetySpotPoint> {
        val latE5s: HashSet<Int> = HashSet()
        for (point in chunk) {
            latE5s.add(SafetySpotCoordKey.of(point).latE5)
        }
        val takenCoords: HashSet<SafetySpotCoordKey> = HashSet(repository.findCoordKeys(type, latE5s))

        val newPoints: ArrayList<SafetySpotPoint> = ArrayList()
        for (point in chunk) {
            val isNewCoord: Boolean = takenCoords.add(SafetySpotCoordKey.of(point))
            if (isNewCoord) {
                newPoints.add(point)
            }
        }
        return newPoints
    }

    private companion object {
        // SafetySpotPoint 의 시퀀스 allocationSize, db-core.yml 의 hibernate.jdbc.batch_size 와 같다.
        const val INSERT_BATCH_SIZE: Int = 1_000

        // WKT 는 PostGIS 가 읽는 좌표 글자 형식이다. 경도를 먼저 쓴다.
        fun pointWkt(point: GeoPoint): String {
            return "SRID=4326;POINT(${point.lng} ${point.lat})"
        }

        fun pathWkt(path: List<GeoPoint>): String {
            if (path.size == 1) {
                return pointWkt(path[0])
            }
            val coords: StringBuilder = StringBuilder()
            for (point in path) {
                if (coords.isNotEmpty()) {
                    coords.append(',')
                }
                coords.append(point.lng).append(' ').append(point.lat)
            }
            return "SRID=4326;LINESTRING($coords)"
        }
    }
}
