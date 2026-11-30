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
}
