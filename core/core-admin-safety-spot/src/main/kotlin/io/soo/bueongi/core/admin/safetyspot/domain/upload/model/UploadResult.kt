package io.soo.bueongi.core.admin.safetyspot.domain.upload.model

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvCoordSystem
import io.soo.bueongi.core.enums.SafetySpotType

data class UploadResult(
    val type: SafetySpotType,
    val coordSystem: SafetySpotCsvCoordSystem,
    val received: Int,
    val saved: Int,
    val skipped: Int,
)
