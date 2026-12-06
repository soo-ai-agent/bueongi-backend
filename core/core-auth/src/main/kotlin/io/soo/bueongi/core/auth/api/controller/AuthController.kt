package io.soo.bueongi.core.auth.api.controller

import io.soo.bueongi.core.auth.api.request.LoginRequest
import io.soo.bueongi.core.auth.api.request.TokenRefreshRequest
import io.soo.bueongi.core.auth.api.response.IdentityResponse
import io.soo.bueongi.core.auth.api.response.TokenResponse
import io.soo.bueongi.core.auth.application.service.AuthService
import io.soo.bueongi.core.auth.domain.model.TokenBundle
import jakarta.validation.Valid
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RestController

@RestController
class AuthController(
    private val authService: AuthService,
) {
    @PostMapping("/api/v1/auth/admin/login")
    fun login(
        @Valid @RequestBody request: LoginRequest,
    ): TokenResponse {
        val token: TokenBundle = authService.login(request.toCommand())
        return TokenResponse.from(token)
    }

    @PostMapping("/api/v1/auth/local/token/refresh")
    fun refresh(
        @Valid @RequestBody request: TokenRefreshRequest,
    ): TokenResponse {
        val token: TokenBundle = authService.refresh(request.refreshToken)
        return TokenResponse.from(token)
    }

    @GetMapping("/api/admin/me")
    fun me(
        // 인증 정보에 든 것이 관리자 계정 번호(Long)가 아니면 null 이 가능함
        @AuthenticationPrincipal userId: Long?,
    ): IdentityResponse {
        val loggedInUserId: Long = authService.identify(userId)
        return IdentityResponse.from(loggedInUserId)
    }
}
