package io.soo.bueongi.core.auth

import io.soo.bueongi.core.auth.api.request.LoginRequest
import io.soo.bueongi.core.auth.domain.config.AuthProperties
import io.soo.bueongi.core.auth.domain.config.JwtProperties
import io.soo.bueongi.core.auth.domain.error.AuthenticationFailedException
import io.soo.bueongi.core.auth.domain.error.InvalidTokenException
import io.soo.bueongi.core.auth.domain.model.JwtKeyMaterial
import io.soo.bueongi.core.auth.domain.service.AuthService
import io.soo.bueongi.core.auth.domain.service.JwtTokenVerifier
import io.soo.bueongi.core.auth.domain.service.TokenService
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.interfaces.RSAPrivateKey
import java.security.interfaces.RSAPublicKey
import java.util.Base64

class AuthServiceTest {
    private val keyPair: KeyPair = KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair()
    private val jwt =
        JwtProperties(
            publicKey = Base64.getEncoder().encodeToString(keyPair.public.encoded),
            privateKey = Base64.getEncoder().encodeToString(keyPair.private.encoded),
        )
    private val auth =
        AuthProperties(
            loginId = "admin",
            passwordHash = BCryptPasswordEncoder().encode("password"),
        )
    private val keys =
        JwtKeyMaterial(
            publicKey = keyPair.public as RSAPublicKey,
            privateKey = keyPair.private as RSAPrivateKey,
            issuer = jwt.issuer,
        )
    private val tokens = TokenService(keys, auth)
    private val service = AuthService(auth, tokens)

    @Test
    fun `관리자 로그인은 부엉이 토큰과 관리자 정보를 반환한다`() {
        val response = service.login(LoginRequest("admin", "password"))
        val verified = JwtTokenVerifier(jwt).verify(response.token.accessToken)

        assertThat(response.user.provider).isEqualTo("BUEONGI")
        assertThat(response.user.roles).containsExactly("ROLE_ADMIN")
        assertThat(verified.userId).isEqualTo(TokenService.ACCOUNT_ID)
        assertThat(verified.roles).containsExactly("ROLE_ADMIN")
    }

    @Test
    fun `잘못된 비밀번호는 인증에 실패한다`() {
        assertThatThrownBy { service.login(LoginRequest("admin", "wrong")) }
            .isInstanceOf(AuthenticationFailedException::class.java)
    }

    @Test
    fun `잘못된 아이디는 비밀번호가 맞아도 인증에 실패한다`() {
        assertThatThrownBy { service.login(LoginRequest("wrong", "password")) }
            .isInstanceOf(AuthenticationFailedException::class.java)
    }

    @Test
    fun `access token 으로는 재발급할 수 없다 - 토큰 종류를 확인한다`() {
        val bundle = tokens.issue()

        assertThatThrownBy { tokens.refresh(bundle.accessToken) }
            .isInstanceOf(AuthenticationFailedException::class.java)
    }

    @Test
    fun `발급자가 다른 토큰은 서명이 같아도 재발급할 수 없다`() {
        val otherIssuer =
            TokenService(
                JwtKeyMaterial(
                    publicKey = keyPair.public as RSAPublicKey,
                    privateKey = keyPair.private as RSAPrivateKey,
                    issuer = "someone-else",
                ),
                auth,
            )
        val foreign = otherIssuer.issue()

        assertThatThrownBy { tokens.refresh(foreign.refreshToken) }
            .isInstanceOf(AuthenticationFailedException::class.java)
    }

    @Test
    fun `재발급은 받은 재발급 토큰을 그대로 돌려줘 만료를 늘리지 않는다`() {
        val bundle = tokens.issue()

        val reissued = tokens.refresh(bundle.refreshToken)

        assertThat(reissued.refreshToken).isEqualTo(bundle.refreshToken)
        assertThat(reissued.refreshExpiresIn).isLessThanOrEqualTo(bundle.refreshExpiresIn)
    }

    @Test
    fun `cost 10 미만의 bcrypt 해시는 설정으로 받지 않는다`() {
        assertThatThrownBy { AuthProperties(loginId = "admin", passwordHash = BCryptPasswordEncoder(4).encode("password")) }
            .isInstanceOf(IllegalArgumentException::class.java)
    }

    @Test
    fun `리프레시 토큰은 관리자 API access token으로 사용할 수 없다`() {
        val bundle = tokens.issue()

        assertThatThrownBy { JwtTokenVerifier(jwt).verify(bundle.refreshToken) }
            .isInstanceOf(InvalidTokenException::class.java)
        assertThat(tokens.refresh(bundle.refreshToken).accessToken).isNotBlank()
    }
}
