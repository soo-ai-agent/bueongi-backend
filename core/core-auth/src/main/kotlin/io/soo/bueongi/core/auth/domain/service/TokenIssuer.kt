package io.soo.bueongi.core.auth.domain.service

import io.jsonwebtoken.Claims
import io.jsonwebtoken.JwtBuilder
import io.jsonwebtoken.JwtException
import io.jsonwebtoken.JwtParser
import io.jsonwebtoken.Jwts
import io.soo.bueongi.core.auth.config.AuthProperties
import io.soo.bueongi.core.auth.domain.error.AuthenticationFailedException
import io.soo.bueongi.core.auth.domain.model.JwtKeyMaterial
import io.soo.bueongi.core.auth.domain.model.TokenBundle
import io.soo.bueongi.core.auth.domain.model.TokenKind
import org.springframework.stereotype.Component
import java.security.interfaces.RSAPrivateKey
import java.security.interfaces.RSAPublicKey
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.util.Date
import java.util.UUID

@Component
class TokenIssuer(
    keyMaterial: JwtKeyMaterial,
    private val authProperties: AuthProperties,
    private val clock: Clock = Clock.systemUTC(),
) {
    private val privateKey: RSAPrivateKey = keyMaterial.privateKey
    private val publicKey: RSAPublicKey = keyMaterial.publicKey
    private val issuer: String = keyMaterial.issuer

    private val tokenParser: JwtParser =
        Jwts.parser()
            .verifyWith(publicKey)
            .requireIssuer(issuer)
            .build()

    fun issue(): TokenBundle =
        TokenBundle(
            accessToken = create(TokenKind.ACCESS, authProperties.accessTokenSeconds),
            tokenType = "Bearer",
            expiresIn = authProperties.accessTokenSeconds,
            refreshToken = create(TokenKind.REFRESH, authProperties.refreshTokenSeconds),
            refreshExpiresIn = authProperties.refreshTokenSeconds,
        )

    fun reissue(refreshToken: String): TokenBundle {
        val claims: Claims =
            try {
                tokenParser.parseSignedClaims(refreshToken).payload
            } catch (e: JwtException) {
                throw AuthenticationFailedException(e)
            } catch (e: IllegalArgumentException) {
                throw AuthenticationFailedException(e)
            }
        val issuedToAccount: Boolean = claims.subject == ACCOUNT_ID.toString()
        val isRefreshToken: Boolean = claims[TOKEN_KIND_CLAIM] == TokenKind.REFRESH.name
        if (!issuedToAccount || !isRefreshToken) {
            throw AuthenticationFailedException()
        }
        // 재발급 토큰은 다시 만들지 않는다 — 다시 만들면 만료가 계속 밀려, 새어 나간 토큰 하나로 끝없이 재발급할 수 있다.
        val refreshExpiresAt: Instant = claims.expiration.toInstant()
        return TokenBundle(
            accessToken = create(TokenKind.ACCESS, authProperties.accessTokenSeconds),
            tokenType = "Bearer",
            expiresIn = authProperties.accessTokenSeconds,
            refreshToken = refreshToken,
            refreshExpiresIn = Duration.between(clock.instant(), refreshExpiresAt).seconds,
        )
    }

    private fun create(kind: TokenKind, lifetimeSeconds: Long): String {
        val issuedAt: Instant = clock.instant()
        val builder: JwtBuilder =
            Jwts.builder()
                .issuer(issuer)
                .subject(ACCOUNT_ID.toString())
                .id(UUID.randomUUID().toString())
                .claim("nickname", "관리자")
                .claim(TOKEN_KIND_CLAIM, kind.name)
                .issuedAt(Date.from(issuedAt))
                .expiration(Date.from(issuedAt.plusSeconds(lifetimeSeconds)))
        if (kind == TokenKind.ACCESS) {
            builder.claim(ROLES_CLAIM, ACCOUNT_ROLES)
        }
        return builder.signWith(privateKey, Jwts.SIG.RS256).compact()
    }

    companion object {
        const val ACCOUNT_ID: Long = 1L
        const val TOKEN_KIND_CLAIM: String = "tokenKind"
        const val ROLES_CLAIM: String = "roles"
        private val ACCOUNT_ROLES: List<String> = listOf("ROLE_ADMIN")
    }
}
