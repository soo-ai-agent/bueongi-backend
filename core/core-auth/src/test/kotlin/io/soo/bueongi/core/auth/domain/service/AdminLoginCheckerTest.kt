package io.soo.bueongi.core.auth.domain.service

import io.soo.bueongi.core.auth.config.AuthProperties
import io.soo.bueongi.core.auth.domain.error.AuthenticationFailedException
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder

class AdminLoginCheckerTest {
    private val auth: AuthProperties =
        AuthProperties(
            loginId = "admin",
            passwordHash = BCryptPasswordEncoder().encode("password"),
            accessTokenSeconds = 900,
            refreshTokenSeconds = 604800,
            koreaOnly = true,
        )
    private val checker: AdminLoginChecker = AdminLoginChecker(auth)

    @Test
    fun `잘못된 비밀번호는 인증에 실패한다`() {
        assertThatThrownBy { checker.check("admin", "wrong") }
            .isInstanceOf(AuthenticationFailedException::class.java)
    }

    @Test
    fun `잘못된 아이디는 비밀번호가 맞아도 인증에 실패한다`() {
        assertThatThrownBy { checker.check("wrong", "password") }
            .isInstanceOf(AuthenticationFailedException::class.java)
    }
}
