package io.soo.bueongi.core.auth.domain.service

import io.soo.bueongi.core.auth.config.AuthProperties
import io.soo.bueongi.core.auth.domain.error.AuthenticationFailedException
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.springframework.stereotype.Component

@Component
class AdminLoginChecker(
    private val authProperties: AuthProperties,
) {
    private val passwordEncoder: BCryptPasswordEncoder = BCryptPasswordEncoder()

    fun check(loginId: String, password: String) {
        val loginIdMatches: Boolean = loginId == authProperties.loginId
        val passwordMatches: Boolean = passwordEncoder.matches(password, authProperties.passwordHash)
        if (!loginIdMatches || !passwordMatches) {
            throw AuthenticationFailedException()
        }
    }
}
