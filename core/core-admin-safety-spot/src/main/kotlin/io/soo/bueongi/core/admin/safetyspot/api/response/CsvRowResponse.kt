package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvSkipReason
import io.soo.bueongi.core.admin.safetyspot.domain.csvfile.model.CsvRow

data class CsvRowResponse(
    val rowNumber: Int,
    val cells: List<String>,
    val status: CsvRowStatus,
    val skipReason: CsvSkipReason?,
) {
    companion object {
        fun from(row: CsvRow): CsvRowResponse =
            when (val result: CsvRowResult = row.result) {
                is CsvRowResult.Loaded -> CsvRowResponse(row.rowNumber, row.cells, CsvRowStatus.LOADED, null)
                is CsvRowResult.Skipped -> CsvRowResponse(row.rowNumber, row.cells, CsvRowStatus.SKIPPED, result.reason)
            }
    }
}
