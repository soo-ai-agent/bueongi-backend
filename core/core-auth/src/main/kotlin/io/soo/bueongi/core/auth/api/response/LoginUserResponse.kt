package io.soo.bueongi.core.auth.api.response

import io.soo.bueongi.core.auth.domain.service.TokenService

data class LoginUserResponse(
    val id: Long,
    val provider: String,
    val email: String,
    val roles: List<String>,
) {
    companion object {
        fun from(email: String): LoginUserResponse {
            return LoginUserResponse(
                id = TokenService.ACCOUNT_ID,
                provider = "BUEONGI",
                email = email,
                roles = TokenService.ACCOUNT_ROLES,
            )
        }
    }
}
