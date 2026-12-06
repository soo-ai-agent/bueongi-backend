package io.soo.bueongi.core.auth.api.response

import io.soo.bueongi.core.auth.domain.model.TokenBundle

data class TokenResponse(
    val token: TokenBundleResponse,
) {
    companion object {
        fun from(token: TokenBundle): TokenResponse {
            return TokenResponse(token = TokenBundleResponse.from(token))
        }
    }
}
