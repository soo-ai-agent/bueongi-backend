package io.soo.bueongi.core.auth.api.response

import io.soo.bueongi.core.auth.domain.model.TokenBundle

data class TokenRefreshResponse(
    val token: TokenBundle,
) {
    companion object {
        fun from(token: TokenBundle): TokenRefreshResponse {
            return TokenRefreshResponse(token = token)
        }
    }
}
