package io.soo.bueongi.core.route.domain.safety.model

data class SafetyWeights(
    val cctv: Double,
    val lamp: Double,
    val bell: Double,
    val safehouse: Double,
    val police: Double,
) {
    val byItem: Map<SafetyItem, Double> =
        mapOf(
            SafetyItem.CCTV to cctv,
            SafetyItem.LAMP to lamp,
            SafetyItem.BELL to bell,
            SafetyItem.SAFEHOUSE to safehouse,
            SafetyItem.POLICE to police,
        )

    val sum: Double
        get() = byItem.values.sum()

    // 자료가 있어 점수에 넣는 항목의 가중치 합. 항목 순서대로 더해 계산 결과가 늘 같다.
    fun coveredSum(coverage: SafetyDataCoverage): Double {
        var total: Double = 0.0
        for (item in SafetyItem.entries) {
            if (coverage.has(item)) {
                total += byItem.getValue(item)
            }
        }
        return total
    }
}
