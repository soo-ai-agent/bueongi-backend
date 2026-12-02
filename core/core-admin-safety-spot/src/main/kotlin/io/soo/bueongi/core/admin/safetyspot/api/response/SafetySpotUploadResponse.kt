package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCoordSystem
import io.soo.bueongi.core.admin.safetyspot.domain.upload.model.SafetySpotUpload
import io.soo.bueongi.core.enums.SafetySpotType

data class SafetySpotUploadResponse(
    val type: SafetySpotType,
    val coordSystem: SafetySpotCoordSystem,
    val received: Int,
    val saved: Int,
    val skipped: Int,
) {
    companion object {
        fun from(upload: SafetySpotUpload): SafetySpotUploadResponse {
            return SafetySpotUploadResponse(
                type = upload.type,
                coordSystem = upload.coordSystem,
                received = upload.received,
                saved = upload.saved,
                skipped = upload.skipped,
            )
        }
    }
}
