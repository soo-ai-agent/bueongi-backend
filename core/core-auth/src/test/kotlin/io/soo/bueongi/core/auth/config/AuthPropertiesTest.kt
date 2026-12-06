package io.soo.bueongi.core.auth.config

import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder

class AuthPropertiesTest {
    @Test
    fun `cost 10 미만의 bcrypt 해시는 설정으로 받지 않는다`() {
        assertThatThrownBy { authProperties(BCryptPasswordEncoder(4).encode("password")) }
            .isInstanceOf(IllegalArgumentException::class.java)
    }

    @Test
    fun `설정 객체를 글자로 바꿔도 비밀값이 나오지 않는다 - 로그에 찍혀도 새지 않게`() {
        val auth: AuthProperties = authProperties(BCryptPasswordEncoder().encode("password"))
        val jwt: JwtProperties = JwtProperties(publicKey = "public-key-value", privateKey = "private-key-value", issuer = "bueongi")

        assertThat(auth.toString()).doesNotContain(auth.passwordHash)
        assertThat(jwt.toString()).doesNotContain(jwt.privateKey)
    }

    private fun authProperties(passwordHash: String): AuthProperties {
        return AuthProperties(
            loginId = "admin",
            passwordHash = passwordHash,
            accessTokenSeconds = 900,
            refreshTokenSeconds = 604800,
            koreaOnly = true,
        )
    }
}
