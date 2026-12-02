package io.soo.bueongi.core.auth.api.controller

import io.soo.bueongi.core.auth.api.request.LoginRequest
import io.soo.bueongi.core.auth.api.request.TokenRefreshRequest
import io.soo.bueongi.core.auth.api.response.IdentityResponse
import io.soo.bueongi.core.auth.api.response.TokenResponse
import io.soo.bueongi.core.auth.domain.service.AuthService
import jakarta.validation.Valid
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RestController

// 로그인과 재발급은 토큰 없이 부르고, /api/admin/me 는 토큰이 있어야 부른다(SecurityConfig 가 /api/admin/** 을 잠근다).
// 잠긴 경로와 열린 경로가 한 클래스에 있어 URL 을 메서드마다 전부 적는다.
@RestController
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
class AuthController(
    private val authService: AuthService,
) {
    @PostMapping("/api/v1/auth/admin/login")
    fun login(
        @Valid @RequestBody request: LoginRequest,
    ): TokenResponse {
        return authService.login(request)
    }

    @PostMapping("/api/v1/auth/local/token/refresh")
    fun refresh(
        @Valid @RequestBody request: TokenRefreshRequest,
    ): TokenResponse {
        return authService.refresh(request)
    }

    @GetMapping("/api/admin/me")
    fun me(authentication: Authentication): IdentityResponse {
        return IdentityResponse.from(authentication)
    }
}
