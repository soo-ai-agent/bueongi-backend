package io.soo.bueongi.core.auth.api.request

import jakarta.validation.constraints.NotBlank

data class TokenRefreshRequest(
    @field:NotBlank val refreshToken: String,
)
