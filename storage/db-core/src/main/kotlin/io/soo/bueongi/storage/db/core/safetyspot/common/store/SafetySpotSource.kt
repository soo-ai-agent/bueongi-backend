package io.soo.bueongi.storage.db.core.safetyspot.common.store

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.RegionTypeCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafePath
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotFreshness
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotOriginCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotRefreshRecord

// 안심시설 조회 창구. 공간 질의는 PostGIS 네이티브 SQL 이라 core 가 좌표 글자 형식(WKT)을 모르게 질의 단위로 감춘다.
// 같은 종류의 같은 좌표(소수 5자리)는 저장할 때 한 행만 남으므로 읽을 때 합치지 않는다.
interface SafetySpotSource {
    // 여러 종류를 한 번에 읽는다. 돌려주는 순서는 types 에 적은 종류 순이고, 같은 종류 안에서는 좌표 순이다.
    fun findWithinRadius(types: List<SafetySpotType>, center: GeoPoint, radiusMeters: Double): List<SafetySpotPoint>

    // points 중 어느 하나에서든 반경 안에 시설이 있는 종류.
    fun findTypesNear(points: List<GeoPoint>, radiusMeters: Double): Set<SafetySpotType>

    // 돌려주는 순서는 findWithinRadius 와 같다.
    fun findAlongPath(types: List<SafetySpotType>, path: List<GeoPoint>, withinMeters: Double): List<SafetySpotPoint>

    fun findByRegion(type: SafetySpotType, regionCode: String): List<SafetySpotPoint>

    // 지역 코드가 있는 가장 가까운 시설. maxMeters 안에 없으면 null.
    fun findNearestWithRegion(type: SafetySpotType, center: GeoPoint, maxMeters: Double): SafetySpotPoint?

    fun countByOrigin(type: SafetySpotType): SafetySpotOriginCount

    fun countByRegion(): List<RegionTypeCount>

    // 그 종류를 업로드한 적이 없으면 null.
    fun findLastUpload(type: SafetySpotType): SafetySpotRefreshRecord?

    val safePaths: List<SafePath>

    // 배포 CDN 의 manifest 가 없으면 신선도를 표기하지 않는다.
    val freshness: SafetySpotFreshness?
}
