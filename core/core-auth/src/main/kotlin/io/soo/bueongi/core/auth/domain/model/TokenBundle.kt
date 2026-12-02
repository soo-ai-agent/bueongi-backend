package io.soo.bueongi.core.auth.domain.model

data class TokenBundle(
    val accessToken: String,
    val tokenType: String,
    val expiresIn: Long,
    val refreshToken: String,
    val refreshExpiresIn: Long,
)
