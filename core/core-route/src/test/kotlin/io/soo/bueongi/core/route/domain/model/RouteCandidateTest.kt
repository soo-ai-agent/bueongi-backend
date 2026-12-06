package io.soo.bueongi.core.route.domain.model

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class RouteCandidateTest {
    @Test
    fun `1분이 안 걸리는 길도 1분으로 친다`() {
        val candidate =
            RouteCandidate(
                searchOption = "0",
                path = emptyList(),
                distanceMeters = 20.0,
                timeSeconds = 20,
                steps = emptyList(),
            )

        assertThat(candidate.timeMinutes).isEqualTo(1)
    }
}
