package io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model

import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

data class SafetySpotCsvReadResult(
    val coordSystem: SafetySpotCsvCoordSystem,
    val received: Int,
    val points: List<SafetySpotPoint>,
) {
    val skipped: Int get() = received - points.size
}
