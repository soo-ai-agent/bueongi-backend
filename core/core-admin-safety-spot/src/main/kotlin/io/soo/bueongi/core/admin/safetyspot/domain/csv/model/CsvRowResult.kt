package io.soo.bueongi.core.admin.safetyspot.domain.csv.model

import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

sealed interface CsvRowResult {
    data class Loaded(
        val point: SafetySpotPoint,
    ) : CsvRowResult

    data class Skipped(
        val reason: CsvSkipReason,
    ) : CsvRowResult
}
