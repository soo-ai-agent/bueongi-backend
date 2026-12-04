package io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model

import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

sealed interface SafetySpotCsvRowResult {
    data class Loaded(
        val point: SafetySpotPoint,
    ) : SafetySpotCsvRowResult

    data class Skipped(
        val reason: SafetySpotCsvSkipReason,
    ) : SafetySpotCsvRowResult
}
