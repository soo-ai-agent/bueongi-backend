package io.soo.bueongi.core.auth.application.command

data class LoginCommand(
    val loginId: String,
    val password: String,
)
