package io.soo.bueongi.core.share.api.response

import com.fasterxml.jackson.annotation.JsonProperty
import io.soo.bueongi.core.share.domain.model.ShareUpdateResult
import java.time.Instant

data class UpdateLocationResponse(
    @param:JsonProperty("updated_at")
    val updatedAt: Instant,
    @param:JsonProperty("expires_at")
    val expiresAt: Instant,
) {
    companion object {
        fun from(result: ShareUpdateResult): UpdateLocationResponse {
            return UpdateLocationResponse(updatedAt = result.updatedAt, expiresAt = result.expiresAt)
        }
    }
}
