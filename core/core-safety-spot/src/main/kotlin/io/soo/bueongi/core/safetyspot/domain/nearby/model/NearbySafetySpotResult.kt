package io.soo.bueongi.core.safetyspot.domain.nearby.model

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

// 한 종류의 주변 안전시설. count 는 반경 안 전체 수이고, closestSpots 는 그중 지도에 그릴 가까운 것들이다.
data class NearbySafetySpotResult(
    val type: SafetySpotType,
    val count: Int,
    val closestSpots: List<SafetySpotPoint>,
)
