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
