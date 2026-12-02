package io.soo.bueongi.core.admin.safetyspot.domain.upload.model

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCoordSystem
import io.soo.bueongi.core.enums.SafetySpotType

data class SafetySpotUpload(
    val type: SafetySpotType,
    val coordSystem: SafetySpotCoordSystem,
    val received: Int,
    val saved: Int,
    val skipped: Int,
)
