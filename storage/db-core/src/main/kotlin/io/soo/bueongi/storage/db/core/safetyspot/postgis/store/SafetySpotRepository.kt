package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.RegionTypeCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotOrigin
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotCoordKey
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query

interface SafetySpotRepository : JpaRepository<SafetySpotPoint, Long> {
    // ---- 공간 조회: PostGIS 함수와 연산자를 써서 네이티브 SQL 이다 ----
    // 네이티브 SQL 에는 변환기가 걸리지 않아 종류를 와이어 값(code)으로 받는다.

    // 도형을 서브쿼리로 감싼다. 그냥 넘기면 같은 문장이 여섯 번째 실행부터 도형을 모르는 계획으로 굳어
    // 10km 경로 조회가 40ms 에서 1.1초가 된다(2026-11-29 실측).
    @Query(
        value =
            "SELECT * FROM safety_spot WHERE type IN (:types) " +
                "AND ST_DWithin(geog, (SELECT ST_GeogFromText(:wkt)), :meters) ORDER BY lat_e5, lng_e5",
        nativeQuery = true,
    )
    fun findNear(types: List<String>, wkt: String, meters: Double): List<SafetySpotPoint>

    // 종류 조건을 걸지 않는다. 종류마다 "있는가"를 물으면 계획이 종류 색인을 따라 그 종류 전체를 훑는 쪽으로 굳을 때가 있어
    // 한 번에 140ms 까지 걸렸다(2026-11-29 실측, 경로 한 번에 206번 호출 합 9.2초).
    @Query(
        value = "SELECT DISTINCT type FROM safety_spot WHERE ST_DWithin(geog, (SELECT ST_GeogFromText(:wkt)), :meters)",
        nativeQuery = true,
    )
    fun findTypesNear(wkt: String, meters: Double): List<String>

    // <-> 는 PostGIS 의 거리 순 정렬 연산자다.
    @Query(
        value =
            "SELECT * FROM safety_spot WHERE type = :type AND region_code <> '' " +
                "AND ST_DWithin(geog, ST_GeogFromText(:wkt), :meters) ORDER BY geog <-> ST_GeogFromText(:wkt) LIMIT 1",
        nativeQuery = true,
    )
    fun findNearestWithRegion(type: String, wkt: String, meters: Double): SafetySpotPoint?

    // ---- 그 밖의 조회와 쓰기 ----

    fun countByTypeAndOrigin(type: SafetySpotType, origin: SafetySpotOrigin): Int

    // 지역 코드가 없는 시설은 빈 코드("")로 찾는다.
    @Query(
        "SELECT p FROM SafetySpotPoint p WHERE p.type = :type AND COALESCE(TRIM(p.regionCode), '') = :regionCode " +
            "ORDER BY p.latE5, p.lngE5",
    )
    fun findByRegion(type: SafetySpotType, regionCode: String): List<SafetySpotPoint>

    // 넣으려는 묶음과 위도(소수 5자리)가 같은 시설의 좌표만 읽는다. 경도까지 같은지는 받는 쪽이 본다.
    @Query(
        "SELECT new io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotCoordKey(p.latE5, p.lngE5) " +
            "FROM SafetySpotPoint p WHERE p.type = :type AND p.latE5 IN :latE5s",
    )
    fun findCoordKeys(type: SafetySpotType, latE5s: Collection<Int>): List<SafetySpotCoordKey>

    // 한국 범위 안의 시설만 중심점 계산에 넣는다(lat, lng 합계와 그 수).
    @Query(
        """
        SELECT new io.soo.bueongi.storage.db.core.safetyspot.common.model.RegionTypeCount(
            COALESCE(p.regionCode, ''),
            p.type,
            CAST(COUNT(p) AS Integer),
            CAST(SUM(CASE WHEN p.origin = :api THEN 1 ELSE 0 END) AS Integer),
            SUM(CASE WHEN p.lat BETWEEN :minLat AND :maxLat AND p.lng BETWEEN :minLng AND :maxLng THEN p.lat ELSE 0.0 END),
            SUM(CASE WHEN p.lat BETWEEN :minLat AND :maxLat AND p.lng BETWEEN :minLng AND :maxLng THEN p.lng ELSE 0.0 END),
            CAST(SUM(CASE WHEN p.lat BETWEEN :minLat AND :maxLat AND p.lng BETWEEN :minLng AND :maxLng THEN 1 ELSE 0 END) AS Integer)
        )
        FROM SafetySpotPoint p
        GROUP BY COALESCE(p.regionCode, ''), p.type
        ORDER BY COALESCE(p.regionCode, ''), p.type
        """,
    )
    fun countByRegion(
        api: SafetySpotOrigin,
        minLat: Double,
        maxLat: Double,
        minLng: Double,
        maxLng: Double,
    ): List<RegionTypeCount>

    // 이름으로 만드는 지우기(deleteBy...)는 행을 다 읽은 뒤 한 행씩 지워서, 한 문장으로 지우게 쿼리를 적는다.
    @Modifying
    @Query("DELETE FROM SafetySpotPoint p WHERE p.type = :type AND p.origin = :origin")
    fun deleteByTypeAndOrigin(type: SafetySpotType, origin: SafetySpotOrigin): Int

    @Modifying
    @Query("DELETE FROM SafetySpotPoint p WHERE p.type = :type AND p.origin = :origin AND p.apiScope IN :apiScopes")
    fun deleteByTypeAndOriginAndApiScopeIn(type: SafetySpotType, origin: SafetySpotOrigin, apiScopes: Collection<String>): Int
}
