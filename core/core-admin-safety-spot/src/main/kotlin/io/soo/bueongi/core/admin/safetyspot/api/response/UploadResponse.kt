package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.upload.model.UploadResult
import io.soo.bueongi.core.enums.SafetySpotType

data class UploadResponse(
    val type: SafetySpotType,
    val coordSystem: String,
    val received: Int,
    val saved: Int,
    val skipped: Int,
) {
    companion object {
        fun from(result: UploadResult): UploadResponse {
            return UploadResponse(
                type = result.type,
                coordSystem = result.coordSystem.wireName,
                received = result.received,
                saved = result.saved,
                skipped = result.skipped,
            )
        }
    }
}
