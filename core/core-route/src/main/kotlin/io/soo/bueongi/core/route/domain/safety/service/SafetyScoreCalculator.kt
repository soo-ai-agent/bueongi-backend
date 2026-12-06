package io.soo.bueongi.core.route.domain.safety.service

import io.soo.bueongi.core.route.domain.safety.model.SafetyDataCoverage
import io.soo.bueongi.core.route.domain.safety.model.SafetyItem
import io.soo.bueongi.core.route.domain.safety.model.SafetySpotCounts
import io.soo.bueongi.core.route.domain.safety.model.SafetyWeights
import org.springframework.stereotype.Component
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

// 경로 근처 시설 수로 안전 점수(0~100)를 계산한다. 시설 저장소를 모르는 순수 계산이다.
// 항목마다 0~1 로 "얼마나 채웠나"를 구하고, 자료가 있는 항목의 가중 평균을 낸 뒤, 범죄주의구간만큼 깎는다.
@Component
class SafetyScoreCalculator {
    // 점수 낼 항목이 하나도 없으면 0점과 구분해 null 이다.
    fun calculate(counts: SafetySpotCounts, km: Double, weights: SafetyWeights, coverage: SafetyDataCoverage): Int? {
        val totalWeight: Double = weights.coveredSum(coverage)
        if (totalWeight <= 0) {
            return null
        }
        val fills: Map<SafetyItem, Double> = fillsOf(counts, km)
        val weighted: Double = weightedSum(fills, weights, coverage)
        val normalized: Double = weighted / totalWeight
        val penalized: Double = applyRiskPenalty(normalized, counts.crimeProneArea, km)
        return (penalized * 100).roundToInt()
    }

    private fun fillsOf(counts: SafetySpotCounts, km: Double): Map<SafetyItem, Double> {
        return mapOf(
            SafetyItem.CCTV to densityAndCountFill(counts.cctv, km, HALF_CCTV_PER_KM),
            SafetyItem.LAMP to densityAndCountFill(counts.lamp, km, HALF_LAMP_PER_KM),
            SafetyItem.BELL to densityAndCountFill(counts.bell, km, HALF_BELL_PER_KM),
            SafetyItem.SAFEHOUSE to fill(counts.safehouse.toDouble(), HALF_SAFEHOUSE_COUNT),
            SafetyItem.POLICE to fill(counts.police.toDouble(), HALF_POLICE_COUNT),
        )
    }

    // 밀도만 보면 시설을 더 많이 지나는 긴 경로가 밀도 희석으로 점수를 못 받는다 — 밀도 채움과 개수 채움을 반씩 섞는다.
    private fun densityAndCountFill(count: Int, km: Double, halfDensityPerKm: Double): Double {
        val densityFill: Double = fill(count / km, halfDensityPerKm)
        val countFill: Double = fill(count.toDouble(), halfDensityPerKm * HALF_COUNT_ROUTE_KM)
        return (densityFill + countFill) / 2
    }

    private fun weightedSum(fills: Map<SafetyItem, Double>, weights: SafetyWeights, coverage: SafetyDataCoverage): Double {
        var weighted: Double = 0.0
        for (item in SafetyItem.entries) {
            if (!coverage.has(item)) {
                continue
            }
            weighted += weights.byItem.getValue(item) * fills.getValue(item)
        }
        return weighted
    }

    private fun applyRiskPenalty(normalized: Double, riskCount: Int, km: Double): Double {
        if (riskCount <= 0) {
            return normalized
        }
        val penalty: Double = MAX_RISK_PENALTY * saturate(riskCount / km, SAT_RISK_PER_KM)
        return max(0.0, normalized - penalty)
    }

    // 반포화점(halfPoint)에서 0.5, 무한대에서 1 에 다가가는 채움 정도.
    private fun fill(value: Double, halfPoint: Double): Double {
        if (value <= 0 || halfPoint <= 0) {
            return 0.0
        }
        return value / (value + halfPoint)
    }

    private fun saturate(value: Double, saturationCeiling: Double): Double {
        if (saturationCeiling <= 0) {
            return 0.0
        }
        return max(0.0, min(1.0, value / saturationCeiling))
    }

    companion object {
        // 아래 세 값은 실측(2026-08-24, 전국 무작위 1.5km 구간 300개) 비영 밀도 중앙값이다.
        const val HALF_CCTV_PER_KM: Double = 2.7

        const val HALF_LAMP_PER_KM: Double = 6.0

        const val HALF_BELL_PER_KM: Double = 1.3

        // 개수 반포화점 = 밀도 반포화점 × 실측 구간 길이 — 밀도와 같은 실측(1.5km 구간 300개)에서 파생한 값이다.
        const val HALF_COUNT_ROUTE_KM: Double = 1.5

        const val HALF_SAFEHOUSE_COUNT: Double = 1.0

        const val HALF_POLICE_COUNT: Double = 1.0

        const val SAT_RISK_PER_KM: Double = 2.0

        const val MAX_RISK_PENALTY: Double = 0.20
    }
}
