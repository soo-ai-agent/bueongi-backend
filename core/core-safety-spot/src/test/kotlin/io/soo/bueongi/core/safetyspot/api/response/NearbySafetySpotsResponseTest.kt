package io.soo.bueongi.core.safetyspot.api.response

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.domain.nearby.model.NearbySafetySpotResult
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class NearbySafetySpotsResponseTest {
    @Test
    fun `종류는 지도 마커 이름으로 바꿔 건수와 함께 싣는다`() {
        val results: List<NearbySafetySpotResult> =
            listOf(
                NearbySafetySpotResult(type = SafetySpotType.CCTV, count = 2, closestSpots = emptyList()),
                NearbySafetySpotResult(type = SafetySpotType.BELL, count = 0, closestSpots = emptyList()),
            )

        val response: NearbySafetySpotsResponse = NearbySafetySpotsResponse.from(results)

        assertThat(response.counts).containsExactly(
            NearbySafetySpotCountResponse(type = "cctv", count = 2),
            NearbySafetySpotCountResponse(type = "bell", count = 0),
        )
    }
}
