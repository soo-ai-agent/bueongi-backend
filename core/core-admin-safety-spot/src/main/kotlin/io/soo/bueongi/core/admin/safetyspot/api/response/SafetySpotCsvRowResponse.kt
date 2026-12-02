package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowLoaded
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowSkipped
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvSkipReason
import io.soo.bueongi.core.admin.safetyspot.domain.csvfile.model.CsvRow

data class SafetySpotCsvRowResponse(
    val rowNumber: Int,
    val cells: List<String>,
    val status: CsvRowStatus,
    // 빠진 행(SKIPPED)에만 이유가 있다.
    val skipReason: CsvSkipReason?,
) {
    companion object {
        fun from(row: CsvRow): SafetySpotCsvRowResponse =
            when (val result: CsvRowResult = row.result) {
                is CsvRowLoaded -> SafetySpotCsvRowResponse(row.rowNumber, row.cells, CsvRowStatus.LOADED, null)
                is CsvRowSkipped -> SafetySpotCsvRowResponse(row.rowNumber, row.cells, CsvRowStatus.SKIPPED, result.reason)
            }
    }
}
