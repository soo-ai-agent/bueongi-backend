package io.soo.bueongi.core.route.domain.safety.model

data class SafetyScoreDetail(
    val routeKm: Double,
    val cctvDensity: Double,
    val lampDensity: Double,
    val bellDensity: Double,
    val safehouseCount: Int,
    val policeCount: Int,
    // 안심귀갓길 자료가 없어 늘 0 이다. 앱이 이 칸을 읽어 응답 모양을 지키려고 남겨 둔다.
    val safePathOverlap: Double = 0.0,
    val crimeProneAreaCount: Int,
    val scoredItems: List<String>,
    val unscoredItems: List<String>,
    val scoredItemRatio: Double,
)
