package io.soo.bueongi.core.auth.api.request

import io.soo.bueongi.core.auth.application.command.LoginCommand
import jakarta.validation.constraints.NotBlank

data class LoginRequest(
    @field:NotBlank val loginId: String,
    @field:NotBlank val password: String,
) {
    fun toCommand(): LoginCommand {
        return LoginCommand(
            loginId = loginId,
            password = password,
        )
    }
}
