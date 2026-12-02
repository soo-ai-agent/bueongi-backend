package io.soo.bueongi.core.auth.domain.model

data class VerifiedToken(
    val userId: Long,
    val roles: List<String>,
)
