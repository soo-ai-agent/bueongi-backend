package io.soo.bueongi.core.auth.api.controller

import io.soo.bueongi.core.auth.api.request.LoginRequest
import io.soo.bueongi.core.auth.api.request.TokenRefreshRequest
import io.soo.bueongi.core.auth.api.response.TokenResponse
import io.soo.bueongi.core.auth.domain.service.AuthService
import jakarta.validation.Valid
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@RequestMapping("/api/v1/auth")
class AuthController(
    private val authService: AuthService,
) {
    @PostMapping("/admin/login")
    fun login(
        @Valid @RequestBody request: LoginRequest,
    ): TokenResponse {
        return authService.login(request)
    }

    @PostMapping("/local/token/refresh")
    fun refresh(
        @Valid @RequestBody request: TokenRefreshRequest,
    ): TokenResponse {
        return authService.refresh(request)
    }
}
