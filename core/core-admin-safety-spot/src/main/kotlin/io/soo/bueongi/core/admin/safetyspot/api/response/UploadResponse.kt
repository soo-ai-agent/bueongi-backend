package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvCoordSystem
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvReadResult
import io.soo.bueongi.core.enums.SafetySpotType

data class UploadResponse(
    val type: SafetySpotType,
    val coordSystem: SafetySpotCsvCoordSystem,
    val received: Int,
    val saved: Int,
    val skipped: Int,
) {
    companion object {
        fun from(type: SafetySpotType, result: SafetySpotCsvReadResult, saved: Int): UploadResponse {
            return UploadResponse(
                type = type,
                coordSystem = result.coordSystem,
                received = result.received,
                saved = saved,
                skipped = result.skipped,
            )
        }
    }
}
