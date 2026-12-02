package io.soo.bueongi.core.auth.api.response

import io.soo.bueongi.core.auth.domain.model.TokenBundle

// 로그인과 토큰 재발급이 같은 모양으로 답한다.
data class TokenResponse(
    val token: TokenBundle,
) {
    companion object {
        fun from(token: TokenBundle): TokenResponse {
            return TokenResponse(token = token)
        }
    }
}
