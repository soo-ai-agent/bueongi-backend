package io.soo.bueongi.core.auth.api.response

import io.soo.bueongi.core.auth.domain.error.AuthenticationFailedException
import org.springframework.security.core.Authentication

data class IdentityResponse(
    val userId: Long,
    val roles: List<String>,
) {
    companion object {
        fun from(authentication: Authentication): IdentityResponse {
            val principal: Any? = authentication.principal
            if (principal !is Long) {
                throw AuthenticationFailedException()
            }
            val userId: Long = principal
            return IdentityResponse(userId = userId, roles = authentication.authorities.map { it.authority })
        }
    }
}
