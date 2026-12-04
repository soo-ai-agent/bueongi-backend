package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvSkipReason
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerRow

data class CsvRowResponse(
    val rowNumber: Int,
    val cells: List<String>,
    val status: CsvRowStatus,
    val skipReason: SafetySpotCsvSkipReason?,
) {
    companion object {
        fun from(row: CsvViewerRow): CsvRowResponse =
            when (val result: SafetySpotCsvRowResult = row.result) {
                is SafetySpotCsvRowResult.Loaded -> CsvRowResponse(row.rowNumber, row.cells, CsvRowStatus.LOADED, null)
                is SafetySpotCsvRowResult.Skipped -> CsvRowResponse(row.rowNumber, row.cells, CsvRowStatus.SKIPPED, result.reason)
            }
    }
}
