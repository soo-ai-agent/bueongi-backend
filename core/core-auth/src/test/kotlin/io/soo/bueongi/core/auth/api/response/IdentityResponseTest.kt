package io.soo.bueongi.core.auth.api.response

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class IdentityResponseTest {
    @Test
    fun `userId 를 그대로 옮긴다`() {
        val response: IdentityResponse = IdentityResponse.from(7L)

        assertThat(response.userId).isEqualTo(7L)
    }
}
