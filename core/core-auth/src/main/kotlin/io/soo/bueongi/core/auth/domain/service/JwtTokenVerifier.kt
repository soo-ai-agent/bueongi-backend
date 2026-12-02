package io.soo.bueongi.core.auth.domain.service

import io.jsonwebtoken.Claims
import io.jsonwebtoken.ExpiredJwtException
import io.jsonwebtoken.JwtException
import io.jsonwebtoken.JwtParser
import io.jsonwebtoken.Jwts
import io.soo.bueongi.core.auth.domain.config.JwtProperties
import io.soo.bueongi.core.auth.domain.config.parseJwtPublicKey
import io.soo.bueongi.core.auth.domain.error.ExpiredTokenException
import io.soo.bueongi.core.auth.domain.error.InvalidTokenException
import io.soo.bueongi.core.auth.domain.model.TokenKind
import io.soo.bueongi.core.auth.domain.model.VerifiedToken
import java.security.interfaces.RSAPublicKey

class JwtTokenVerifier(
    key: RSAPublicKey,
    issuer: String,
) {
    private val tokenParser: JwtParser =
        Jwts.parser()
            .verifyWith(key)
            .requireIssuer(issuer)
            .build()

    constructor(properties: JwtProperties) : this(
        parseJwtPublicKey(properties.publicKey),
        properties.issuer,
    )

    fun verify(token: String): VerifiedToken {
        if (token.isBlank()) {
            throw InvalidTokenException("empty token")
        }
        val claims: Claims =
            try {
                tokenParser.parseSignedClaims(token).payload
            } catch (e: ExpiredJwtException) {
                throw ExpiredTokenException(e)
            } catch (e: JwtException) {
                throw InvalidTokenException("token verification failed", e)
            } catch (e: IllegalArgumentException) {
                throw InvalidTokenException("malformed token", e)
            }

        val userId: Long =
            claims.subject?.toLongOrNull()
                ?: throw InvalidTokenException("missing or non-numeric sub claim")
        // 이 서버가 발급하는 토큰의 주인은 계정 하나뿐이다. 같은 키로 서명됐더라도 다른 주인의 토큰은 받지 않는다(재발급 검증과 같은 기준).
        if (userId != TokenService.ACCOUNT_ID) {
            throw InvalidTokenException("token not issued to this account")
        }

        val roles: List<String> =
            (claims["roles"] as? List<*>)
                ?.filterIsInstance<String>()
                ?: emptyList()

        if (claims["tokenKind"] != TokenKind.ACCESS.name) {
            throw InvalidTokenException("access token required")
        }

        return VerifiedToken(
            userId = userId,
            roles = roles,
        )
    }
}
