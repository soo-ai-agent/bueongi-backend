package io.soo.bueongi.core.auth.api.response

import io.soo.bueongi.core.auth.domain.error.AuthenticationFailedException
import org.springframework.security.core.Authentication

// 토큰의 주인. 관리자 API 에 들어온 요청은 이미 관리자 권한 검사를 통과했으므로 권한은 따로 싣지 않는다.
data class IdentityResponse(
    val userId: Long,
) {
    companion object {
        fun from(authentication: Authentication): IdentityResponse {
            val principal: Any? = authentication.principal
            if (principal !is Long) {
                throw AuthenticationFailedException()
            }
            return IdentityResponse(userId = principal)
        }
    }
}
