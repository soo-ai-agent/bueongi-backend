package io.soo.bueongi.core.auth.domain.service

import io.soo.bueongi.core.auth.api.request.LoginRequest
import io.soo.bueongi.core.auth.api.request.TokenRefreshRequest
import io.soo.bueongi.core.auth.api.response.LoginResponse
import io.soo.bueongi.core.auth.api.response.TokenRefreshResponse
import io.soo.bueongi.core.auth.domain.config.AuthProperties
import io.soo.bueongi.core.auth.domain.error.AuthenticationFailedException
import io.soo.bueongi.core.auth.domain.model.TokenBundle
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder

class AuthService(
    private val properties: AuthProperties,
    private val tokenService: TokenService,
) {
    private val passwordEncoder = BCryptPasswordEncoder()

    fun login(request: LoginRequest): LoginResponse {
        val loginIdMatches: Boolean = request.loginId == properties.loginId
        val passwordMatches: Boolean = passwordEncoder.matches(request.password, properties.passwordHash)
        if (!loginIdMatches || !passwordMatches) {
            throw AuthenticationFailedException()
        }
        val token: TokenBundle = tokenService.issue()
        return LoginResponse.from(token, properties.email)
    }

    fun refresh(request: TokenRefreshRequest): TokenRefreshResponse {
        val reissued: TokenBundle = tokenService.refresh(request.refreshToken)
        return TokenRefreshResponse.from(reissued)
    }
}
