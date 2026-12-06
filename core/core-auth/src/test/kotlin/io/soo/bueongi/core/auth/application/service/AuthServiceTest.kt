package io.soo.bueongi.core.auth.application.service

import io.soo.bueongi.core.auth.application.command.LoginCommand
import io.soo.bueongi.core.auth.config.AuthProperties
import io.soo.bueongi.core.auth.domain.error.AuthenticationFailedException
import io.soo.bueongi.core.auth.domain.model.JwtKeyMaterial
import io.soo.bueongi.core.auth.domain.model.TokenBundle
import io.soo.bueongi.core.auth.domain.model.VerifiedToken
import io.soo.bueongi.core.auth.domain.service.AdminLoginChecker
import io.soo.bueongi.core.auth.domain.service.JwtTokenVerifier
import io.soo.bueongi.core.auth.domain.service.TokenIssuer
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.interfaces.RSAPrivateKey
import java.security.interfaces.RSAPublicKey

class AuthServiceTest {
    private val keyPair: KeyPair = KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair()
    private val auth: AuthProperties =
        AuthProperties(
            loginId = "admin",
            passwordHash = BCryptPasswordEncoder().encode("password"),
            accessTokenSeconds = 900,
            refreshTokenSeconds = 604800,
            koreaOnly = true,
        )
    private val keys: JwtKeyMaterial =
        JwtKeyMaterial(
            publicKey = keyPair.public as RSAPublicKey,
            privateKey = keyPair.private as RSAPrivateKey,
            issuer = "bueongi",
        )
    private val service: AuthService = AuthService(AdminLoginChecker(auth), TokenIssuer(keys, auth))

    @Test
    fun `로그인은 이 계정의 관리자 권한 토큰을 반환한다`() {
        val token: TokenBundle = service.login(LoginCommand("admin", "password"))
        val verified: VerifiedToken = JwtTokenVerifier(keys).verify(token.accessToken)

        assertThat(verified.userId).isEqualTo(TokenIssuer.ACCOUNT_ID)
        assertThat(verified.roles).containsExactly("ROLE_ADMIN")
    }

    @Test
    fun `인증 정보에 계정 번호가 없으면 401 로 이어지는 인증 예외다`() {
        assertThatThrownBy { service.identify(null) }
            .isInstanceOf(AuthenticationFailedException::class.java)
    }
}
