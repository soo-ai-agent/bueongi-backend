package io.soo.bueongi.core.auth.api.response

import io.soo.bueongi.core.auth.domain.model.TokenBundle

data class LoginResponse(
    val token: TokenBundle,
    val user: LoginUserResponse,
) {
    companion object {
        fun from(token: TokenBundle, email: String): LoginResponse {
            return LoginResponse(token = token, user = LoginUserResponse.from(email))
        }
    }
}
