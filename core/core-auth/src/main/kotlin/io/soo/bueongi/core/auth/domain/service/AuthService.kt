package io.soo.bueongi.core.auth.domain.service

import io.soo.bueongi.core.auth.api.request.LoginRequest
import io.soo.bueongi.core.auth.api.request.TokenRefreshRequest
import io.soo.bueongi.core.auth.api.response.TokenResponse
import io.soo.bueongi.core.auth.domain.config.AuthProperties
import io.soo.bueongi.core.auth.domain.error.AuthenticationFailedException
import io.soo.bueongi.core.auth.domain.model.TokenBundle
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.springframework.stereotype.Service

@Service
class AuthService(
    private val properties: AuthProperties,
    private val tokenService: TokenService,
) {
    private val passwordEncoder = BCryptPasswordEncoder()

    fun login(request: LoginRequest): TokenResponse {
        val loginIdMatches: Boolean = request.loginId == properties.loginId
        val passwordMatches: Boolean = passwordEncoder.matches(request.password, properties.passwordHash)
        if (!loginIdMatches || !passwordMatches) {
            throw AuthenticationFailedException()
        }
        val token: TokenBundle = tokenService.issue()
        return TokenResponse.from(token)
    }

    fun refresh(request: TokenRefreshRequest): TokenResponse {
        val reissued: TokenBundle = tokenService.refresh(request.refreshToken)
        return TokenResponse.from(reissued)
    }
}
