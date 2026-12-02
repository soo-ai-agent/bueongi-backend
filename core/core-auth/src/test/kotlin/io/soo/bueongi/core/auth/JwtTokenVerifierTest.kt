package io.soo.bueongi.core.auth

import io.jsonwebtoken.Jwts
import io.soo.bueongi.core.auth.domain.error.ExpiredTokenException
import io.soo.bueongi.core.auth.domain.error.InvalidTokenException
import io.soo.bueongi.core.auth.domain.model.JwtKeyMaterial
import io.soo.bueongi.core.auth.domain.model.TokenKind
import io.soo.bueongi.core.auth.domain.model.VerifiedToken
import io.soo.bueongi.core.auth.domain.service.JwtTokenVerifier
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.PrivateKey
import java.security.interfaces.RSAPrivateKey
import java.security.interfaces.RSAPublicKey
import java.util.Date

class JwtTokenVerifierTest {
    private val keyPair: KeyPair = KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair()

    private fun verifierFor(publicKey: RSAPublicKey): JwtTokenVerifier {
        val keys = JwtKeyMaterial(publicKey = publicKey, privateKey = keyPair.private as RSAPrivateKey, issuer = "bueongi")
        return JwtTokenVerifier(keys)
    }

    private fun token(
        signingKey: PrivateKey = keyPair.private,
        subject: String = "1",
        roles: List<String>? = listOf("ROLE_ADMIN"),
        expiresAt: Date = Date(System.currentTimeMillis() + 60_000),
    ): String {
        val builder =
            Jwts.builder()
                .issuer("bueongi")
                .subject(subject)
                .claim("tokenKind", TokenKind.ACCESS.name)
                .issuedAt(Date())
                .expiration(expiresAt)
        if (roles != null) {
            builder.claim("roles", roles)
        }
        return builder.claim("nickname", "관리자").signWith(signingKey, Jwts.SIG.RS256).compact()
    }

    @Test
    fun `유효한 ROLE_ADMIN 토큰을 검증해 userId 와 roles 를 추출한다`() {
        val verified: VerifiedToken = verifierFor(keyPair.public as RSAPublicKey).verify(token())

        assertThat(verified.userId).isEqualTo(1L)
        assertThat(verified.roles).containsExactly("ROLE_ADMIN")
    }

    @Test
    fun `roles 클레임이 없으면 빈 목록으로 추출한다`() {
        val verified: VerifiedToken = verifierFor(keyPair.public as RSAPublicKey).verify(token(roles = null))

        assertThat(verified.roles).isEmpty()
    }

    @Test
    fun `이 서버 계정이 아닌 주인(sub)의 토큰은 InvalidTokenException 이다`() {
        val otherAccount: String = token(subject = "42")

        assertThatThrownBy { verifierFor(keyPair.public as RSAPublicKey).verify(otherAccount) }
            .isInstanceOf(InvalidTokenException::class.java)
    }

    @Test
    fun `만료된 토큰은 ExpiredTokenException 이다`() {
        val expired: String = token(expiresAt = Date(System.currentTimeMillis() - 1_000))

        assertThatThrownBy { verifierFor(keyPair.public as RSAPublicKey).verify(expired) }
            .isInstanceOf(ExpiredTokenException::class.java)
    }

    @Test
    fun `다른 키로 서명한 토큰은 InvalidTokenException 이다`() {
        val otherKey: KeyPair = KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair()
        val forged: String = token(signingKey = otherKey.private)

        assertThatThrownBy { verifierFor(keyPair.public as RSAPublicKey).verify(forged) }
            .isInstanceOf(InvalidTokenException::class.java)
    }
}
