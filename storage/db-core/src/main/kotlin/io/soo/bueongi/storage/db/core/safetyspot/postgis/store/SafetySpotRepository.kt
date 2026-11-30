package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

// 거리 조건(ST_DWithin)은 PostGIS 함수라 네이티브 SQL 이다. 네이티브 SQL 에는 변환기가 걸리지 않아 종류를 와이어 값(code)으로 받는다.
interface SafetySpotRepository : JpaRepository<SafetySpotPoint, Long> {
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

    @Query(
        value =
            "SELECT * FROM safety_spot WHERE type = :type AND coalesce(trim(region_code), '') = :regionCode " +
                "ORDER BY lat_e5, lng_e5",
        nativeQuery = true,
    )
    fun findByRegion(type: String, regionCode: String): List<SafetySpotPoint>

    @Query(
        value =
            "SELECT * FROM safety_spot WHERE type = :type AND region_code <> '' " +
                "AND ST_DWithin(geog, ST_GeogFromText(:wkt), :meters) ORDER BY geog <-> ST_GeogFromText(:wkt) LIMIT 1",
        nativeQuery = true,
    )
    fun findNearestWithRegion(type: String, wkt: String, meters: Double): SafetySpotPoint?

    // origin 은 'upload' 또는 'api' 다.
    @Query(value = "SELECT count(*) FROM safety_spot WHERE type = :type AND origin = :origin", nativeQuery = true)
    fun countByOrigin(type: String, origin: String): Int

    fun countByType(type: SafetySpotType): Int
}
