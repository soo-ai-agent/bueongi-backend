package io.soo.bueongi.core.auth.api.response

import io.soo.bueongi.core.auth.domain.model.TokenBundle

data class TokenBundleResponse(
    val accessToken: String,
    val tokenType: String,
    val expiresIn: Long,
    val refreshToken: String,
    val refreshExpiresIn: Long,
) {
    companion object {
        fun from(token: TokenBundle): TokenBundleResponse {
            return TokenBundleResponse(
                accessToken = token.accessToken,
                tokenType = token.tokenType,
                expiresIn = token.expiresIn,
                refreshToken = token.refreshToken,
                refreshExpiresIn = token.refreshExpiresIn,
            )
        }
    }
}
