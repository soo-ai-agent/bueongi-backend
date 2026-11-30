package io.soo.bueongi.core.route.domain.safety.model

import kotlin.math.roundToInt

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
) {
    companion object {
        // km 는 밀도를 나눌 길이다. 길이가 0 인 경로도 나눌 수 있게 SafetyScorer 가 정한다.
        fun from(
            routeKm: Double,
            km: Double,
            counts: SafetySpotCounts,
            coverage: SafetyDataCoverage,
            weights: SafetyWeights,
        ): SafetyScoreDetail {
            return SafetyScoreDetail(
                routeKm = round3(routeKm),
                cctvDensity = round2(counts.cctv / km),
                lampDensity = round2(counts.lamp / km),
                bellDensity = round2(counts.bell / km),
                safehouseCount = counts.safehouse,
                policeCount = counts.police,
                crimeProneAreaCount = counts.crimeProneArea,
                scoredItems = wireNamesOf(coverage.covered),
                unscoredItems = wireNamesOf(coverage.missing),
                scoredItemRatio = round3(weights.coveredSum(coverage)),
            )
        }

        private fun wireNamesOf(items: Collection<SafetyItem>): List<String> {
            val names: ArrayList<String> = ArrayList(items.size)
            for (item in items) {
                names.add(item.wireName)
            }
            return names
        }

        private fun round2(value: Double): Double {
            return (value * 100).roundToInt() / 100.0
        }

        private fun round3(value: Double): Double {
            return (value * 1000).roundToInt() / 1000.0
        }
    }
}
