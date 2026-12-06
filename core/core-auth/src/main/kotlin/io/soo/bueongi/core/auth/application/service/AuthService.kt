package io.soo.bueongi.core.auth.application.service

import io.soo.bueongi.core.auth.application.command.LoginCommand
import io.soo.bueongi.core.auth.domain.error.AuthenticationFailedException
import io.soo.bueongi.core.auth.domain.model.TokenBundle
import io.soo.bueongi.core.auth.domain.service.AdminLoginChecker
import io.soo.bueongi.core.auth.domain.service.TokenIssuer
import org.springframework.stereotype.Service

@Service
class AuthService(
    private val adminLoginChecker: AdminLoginChecker,
    private val tokenIssuer: TokenIssuer,
) {
    fun login(command: LoginCommand): TokenBundle {
        adminLoginChecker.check(command.loginId, command.password)
        return tokenIssuer.issue()
    }

    fun refresh(refreshToken: String): TokenBundle {
        return tokenIssuer.reissue(refreshToken)
    }

    fun identify(userId: Long?): Long {
        if (userId == null) {
            throw AuthenticationFailedException()
        }
        return userId
    }
}
