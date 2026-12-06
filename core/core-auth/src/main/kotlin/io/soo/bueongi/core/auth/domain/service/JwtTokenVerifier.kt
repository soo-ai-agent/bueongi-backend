package io.soo.bueongi.core.auth.domain.service

import io.jsonwebtoken.Claims
import io.jsonwebtoken.ExpiredJwtException
import io.jsonwebtoken.JwtException
import io.jsonwebtoken.JwtParser
import io.jsonwebtoken.Jwts
import io.soo.bueongi.core.auth.domain.error.ExpiredTokenException
import io.soo.bueongi.core.auth.domain.error.InvalidTokenException
import io.soo.bueongi.core.auth.domain.model.JwtKeyMaterial
import io.soo.bueongi.core.auth.domain.model.TokenKind
import io.soo.bueongi.core.auth.domain.model.VerifiedToken
import org.springframework.stereotype.Component

@Component
class JwtTokenVerifier(
    keyMaterial: JwtKeyMaterial,
) {
    private val tokenParser: JwtParser =
        Jwts.parser()
            .verifyWith(keyMaterial.publicKey)
            .requireIssuer(keyMaterial.issuer)
            .build()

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

        val userId: Long? = claims.subject?.toLongOrNull()
        if (userId == null) {
            throw InvalidTokenException("missing or non-numeric sub claim")
        }
        if (userId != TokenIssuer.ACCOUNT_ID) {
            throw InvalidTokenException("token not issued to this account")
        }

        val roles: List<String> =
            (claims[TokenIssuer.ROLES_CLAIM] as? List<*>)
                ?.filterIsInstance<String>()
                ?: emptyList()

        if (claims[TokenIssuer.TOKEN_KIND_CLAIM] != TokenKind.ACCESS.name) {
            throw InvalidTokenException("access token required")
        }

        return VerifiedToken(
            userId = userId,
            roles = roles,
        )
    }
}
