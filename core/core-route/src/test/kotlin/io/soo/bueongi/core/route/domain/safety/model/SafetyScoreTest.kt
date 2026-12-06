package io.soo.bueongi.core.route.domain.safety.model

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class SafetyScoreTest {
    @Test
    fun `점수를 낼 수 없으면 0점이라 하지 않고 자료가 없다고 설명한다`() {
        val score = SafetyScore(score = null, scoreDetail = scoreDetail(cctvDensity = 0.0))

        assertThat(score.describe()).isEqualTo("이 지역 안심시설 자료가 없어 안전 점수를 낼 수 없습니다")
    }

    private fun scoreDetail(cctvDensity: Double): SafetyScoreDetail {
        return SafetyScoreDetail(
            routeKm = 0.88,
            cctvDensity = cctvDensity,
            lampDensity = 0.0,
            bellDensity = 0.0,
            safehouseCount = 0,
            policeCount = 0,
            crimeProneAreaCount = 0,
            scoredItems = emptyList(),
            unscoredItems = emptyList(),
            scoredItemRatio = 0.0,
        )
    }
}
