package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.RegionTypeCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotOriginCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotRefreshRecord
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotSource
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotWriter
import io.soo.bueongi.support.util.KOREA_MAX_LAT
import io.soo.bueongi.support.util.KOREA_MAX_LNG
import io.soo.bueongi.support.util.KOREA_MIN_LAT
import io.soo.bueongi.support.util.KOREA_MIN_LNG
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate
import org.springframework.stereotype.Repository
import org.springframework.transaction.support.TransactionTemplate
import java.sql.ResultSet
import java.sql.Timestamp
import java.time.Clock

// 안심시설을 PostGIS 에 둔다. 거리 판정은 geography(구면, 미터)라 위도에 따라 칸 크기가 달라지는 문제가 없다.
// 시설 읽기는 SafetySpotRepository(JPA)가 한다. 여기 남은 SQL 은 엔티티로 다루지 않는 것이다 —
// 수십만 줄 묶음 넣기(겹치는 좌표는 DB 가 거른다), 지역별 집계, 업로드 기록.
@Repository
class PostgisSafetySpotStore(
    private val repository: SafetySpotRepository,
    private val jdbc: NamedParameterJdbcTemplate,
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
        return repository.findByRegion(type.code, regionCode)
    }

    override fun findNearestWithRegion(type: SafetySpotType, center: GeoPoint, maxMeters: Double): SafetySpotPoint? {
        return repository.findNearestWithRegion(type.code, pointWkt(center), maxMeters)
    }

    override fun countByOrigin(type: SafetySpotType): SafetySpotOriginCount {
        return SafetySpotOriginCount(
            fileCount = repository.countByOrigin(type.code, ORIGIN_UPLOAD),
            apiCount = repository.countByOrigin(type.code, ORIGIN_API),
        )
    }

    override fun countByRegion(): List<RegionTypeCount> {
        val params: MapSqlParameterSource =
            MapSqlParameterSource()
                .addValue("minLat", KOREA_MIN_LAT)
                .addValue("maxLat", KOREA_MAX_LAT)
                .addValue("minLng", KOREA_MIN_LNG)
                .addValue("maxLng", KOREA_MAX_LNG)
        // 지금 코드가 모르는 종류의 줄(옛 데이터)은 null 로 받아 뺀다.
        val rows: List<RegionTypeCount?> =
            jdbc.query(COUNT_BY_REGION_SQL, params) { rs: ResultSet, _: Int ->
                val type: SafetySpotType? = SafetySpotType.ofCode(rs.getString("type"))
                if (type == null) {
                    null
                } else {
                    RegionTypeCount(
                        regionCode = rs.getString("region_code"),
                        type = type,
                        total = rs.getInt("total"),
                        apiCount = rs.getInt("api_count"),
                        latSum = rs.getDouble("lat_sum"),
                        lngSum = rs.getDouble("lng_sum"),
                        locatedCount = rs.getInt("located_count"),
                    )
                }
            }
        return rows.filterNotNull()
    }

    override fun findLastUpload(type: SafetySpotType): SafetySpotRefreshRecord? {
        val params: MapSqlParameterSource = MapSqlParameterSource().addValue("type", type.code)
        val records: List<SafetySpotRefreshRecord> =
            jdbc.query(FIND_LAST_UPLOAD_SQL, params) { rs: ResultSet, _: Int ->
                SafetySpotRefreshRecord(savedAtMs = rs.getTimestamp("uploaded_at").time, replacedCount = rs.getInt("row_count"))
            }
        return records.firstOrNull()
    }

    override fun replaceUpload(type: SafetySpotType, points: List<SafetySpotPoint>) {
        val regionCodes: LinkedHashSet<String> = LinkedHashSet()
        for (point in points) {
            if (point.regionCode != null) {
                regionCodes.add(point.regionCode)
            }
        }
        transactions.executeWithoutResult {
            val params: MapSqlParameterSource = MapSqlParameterSource().addValue("type", type.code)
            jdbc.update(DELETE_UPLOAD_ROWS_SQL, params)
            // 업로드에 든 지역은 외부 API 로 받은 행을 쓰지 않는다 — 같은 시설을 좌표만 조금 달리 두 번 세지 않게.
            if (regionCodes.isNotEmpty()) {
                jdbc.update(DELETE_API_ROWS_IN_REGIONS_SQL, params.addValue("regionCodes", regionCodes))
            }
            insertPoints(type, ORIGIN_UPLOAD, apiScope = null, points)
            saveUploadRecord(type, points.size)
        }
        log.info("안심시설 업로드 교체: type={}, count={}", type.code, points.size)
    }

    override fun appendNew(type: SafetySpotType, scope: String, points: List<SafetySpotPoint>): Int {
        var appended: Int = 0
        transactions.executeWithoutResult {
            // ponytail: 넣은 수를 앞뒤 행 수의 차로 센다. 같은 종류를 동시에 받으면 수가 섞인다 — 받기는 관리자가 하나씩 실행한다.
            val before: Int = repository.countByType(type)
            insertPoints(type, ORIGIN_API, apiScope = scope, points)
            appended = repository.countByType(type) - before
        }
        log.info("안심시설 API 추가: type={}, scope={}, received={}, appended={}", type.code, scope, points.size, appended)
        return appended
    }

    private fun findNear(types: List<SafetySpotType>, wkt: String, meters: Double): List<SafetySpotPoint> {
        if (types.isEmpty()) {
            return emptyList()
        }
        val typeCodes: List<String> = types.map { it.code }
        val found: List<SafetySpotPoint> = repository.findNear(typeCodes, wkt, meters)
        return found.sortedBy { types.indexOf(it.type) }
    }

    // apiScope 는 외부 API 로 받은 범위다. 업로드 행은 null 이다.
    private fun insertPoints(type: SafetySpotType, origin: String, apiScope: String?, points: List<SafetySpotPoint>) {
        for (chunk in points.chunked(INSERT_BATCH_SIZE)) {
            val batch: Array<MapSqlParameterSource> = Array(chunk.size) { i -> insertParams(type, origin, apiScope, chunk[i]) }
            jdbc.batchUpdate(INSERT_SQL, batch)
        }
    }

    private fun insertParams(type: SafetySpotType, origin: String, apiScope: String?, point: SafetySpotPoint): MapSqlParameterSource {
        return MapSqlParameterSource()
            .addValue("type", type.code)
            .addValue("origin", origin)
            .addValue("apiScope", apiScope)
            .addValue("regionCode", point.regionCode)
            .addValue("name", point.name)
            .addValue("address", point.address)
            .addValue("phone", point.phone)
            .addValue("purpose", point.purpose)
            .addValue("cameraCount", point.cameraCount)
            .addValue("lat", point.lat)
            .addValue("lng", point.lng)
    }

    private fun saveUploadRecord(type: SafetySpotType, rowCount: Int) {
        val params: MapSqlParameterSource =
            MapSqlParameterSource()
                .addValue("type", type.code)
                .addValue("rowCount", rowCount)
                .addValue("uploadedAt", Timestamp.from(clock.instant()))
        jdbc.update(SAVE_UPLOAD_RECORD_SQL, params)
    }

    private companion object {
        // safety_spot.origin 의 값이다.
        const val ORIGIN_UPLOAD: String = "upload"
        const val ORIGIN_API: String = "api"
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

        const val COUNT_BY_REGION_SQL: String =
            "SELECT coalesce(region_code, '') AS region_code, type, count(*) AS total, " +
                "count(*) FILTER (WHERE origin = 'api') AS api_count, " +
                "coalesce(sum(lat) FILTER (WHERE lat BETWEEN :minLat AND :maxLat AND lng BETWEEN :minLng AND :maxLng), 0) AS lat_sum, " +
                "coalesce(sum(lng) FILTER (WHERE lat BETWEEN :minLat AND :maxLat AND lng BETWEEN :minLng AND :maxLng), 0) AS lng_sum, " +
                "count(*) FILTER (WHERE lat BETWEEN :minLat AND :maxLat AND lng BETWEEN :minLng AND :maxLng) AS located_count " +
                "FROM safety_spot GROUP BY 1, 2 ORDER BY 1, 2"

        const val DELETE_UPLOAD_ROWS_SQL: String = "DELETE FROM safety_spot WHERE type = :type AND origin = 'upload'"

        const val DELETE_API_ROWS_IN_REGIONS_SQL: String =
            "DELETE FROM safety_spot WHERE type = :type AND origin = 'api' AND api_scope IN (:regionCodes)"

        // 같은 종류의 같은 좌표(소수 5자리)가 이미 있으면 넣지 않는다.
        const val INSERT_SQL: String =
            "INSERT INTO safety_spot (type, origin, api_scope, region_code, name, address, phone, purpose, camera_count, lat, lng) " +
                "VALUES (:type, :origin, :apiScope, :regionCode, :name, :address, :phone, :purpose, :cameraCount, :lat, :lng) " +
                "ON CONFLICT (type, lat_e5, lng_e5) DO NOTHING"

        const val SAVE_UPLOAD_RECORD_SQL: String =
            "INSERT INTO safety_spot_upload (type, row_count, uploaded_at) VALUES (:type, :rowCount, :uploadedAt) " +
                "ON CONFLICT (type) DO UPDATE SET row_count = EXCLUDED.row_count, uploaded_at = EXCLUDED.uploaded_at"

        const val FIND_LAST_UPLOAD_SQL: String =
            "SELECT uploaded_at, row_count FROM safety_spot_upload WHERE type = :type"
    }
}
