package io.soo.bueongi.core.auth.domain.service

import io.jsonwebtoken.JwtException
import io.soo.bueongi.core.auth.config.AuthProperties
import io.soo.bueongi.core.auth.domain.error.AuthenticationFailedException
import io.soo.bueongi.core.auth.domain.error.InvalidTokenException
import io.soo.bueongi.core.auth.domain.model.JwtKeyMaterial
import io.soo.bueongi.core.auth.domain.model.TokenBundle
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.interfaces.RSAPrivateKey
import java.security.interfaces.RSAPublicKey

class TokenIssuerTest {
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
    private val tokens: TokenIssuer = TokenIssuer(keys, auth)

    @Test
    fun `access token 으로는 재발급할 수 없다 - 토큰 종류를 확인한다`() {
        val bundle: TokenBundle = tokens.issue()

        assertThatThrownBy { tokens.reissue(bundle.accessToken) }
            .isInstanceOf(AuthenticationFailedException::class.java)
    }

    @Test
    fun `발급자가 다른 토큰은 서명이 같아도 재발급할 수 없다`() {
        val otherIssuer: TokenIssuer =
            TokenIssuer(
                JwtKeyMaterial(
                    publicKey = keyPair.public as RSAPublicKey,
                    privateKey = keyPair.private as RSAPrivateKey,
                    issuer = "someone-else",
                ),
                auth,
            )
        val foreign: TokenBundle = otherIssuer.issue()

        assertThatThrownBy { tokens.reissue(foreign.refreshToken) }
            .isInstanceOf(AuthenticationFailedException::class.java)
            .hasCauseInstanceOf(JwtException::class.java)
    }

    @Test
    fun `재발급은 받은 재발급 토큰을 그대로 돌려줘 만료를 늘리지 않는다`() {
        val bundle: TokenBundle = tokens.issue()

        val reissued: TokenBundle = tokens.reissue(bundle.refreshToken)

        assertThat(reissued.refreshToken).isEqualTo(bundle.refreshToken)
        assertThat(reissued.refreshExpiresIn).isLessThanOrEqualTo(bundle.refreshExpiresIn)
    }

    @Test
    fun `리프레시 토큰은 관리자 API access token으로 사용할 수 없다`() {
        val bundle: TokenBundle = tokens.issue()

        assertThatThrownBy { JwtTokenVerifier(keys).verify(bundle.refreshToken) }
            .isInstanceOf(InvalidTokenException::class.java)
        assertThat(tokens.reissue(bundle.refreshToken).accessToken).isNotBlank()
    }
}
