package io.soo.bueongi.core.auth.api.response

data class IdentityResponse(
    val userId: Long,
) {
    companion object {
        fun from(userId: Long): IdentityResponse {
            return IdentityResponse(userId = userId)
        }
    }
}
