package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCsvSkipReason
import io.soo.bueongi.core.admin.safetyspot.domain.csvfile.model.CsvFileRow

data class CsvRowResponse(
    val rowNumber: Int,
    val cells: List<String>,
    val status: CsvRowStatus,
    val skipReason: SafetySpotCsvSkipReason?,
) {
    companion object {
        fun from(row: CsvFileRow): CsvRowResponse =
            when (val result: SafetySpotCsvRowResult = row.result) {
                is SafetySpotCsvRowResult.Loaded -> CsvRowResponse(row.rowNumber, row.cells, CsvRowStatus.LOADED, null)
                is SafetySpotCsvRowResult.Skipped -> CsvRowResponse(row.rowNumber, row.cells, CsvRowStatus.SKIPPED, result.reason)
            }
    }
}
