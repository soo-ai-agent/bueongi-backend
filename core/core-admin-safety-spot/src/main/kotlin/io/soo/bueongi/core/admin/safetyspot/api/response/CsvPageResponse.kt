package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerPage
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerRow

data class CsvPageResponse(
    val header: List<String>,
    val rows: List<CsvRowResponse>,
    val totalRows: Int,
    val loadedRows: Int,
    val skippedRows: Int,
    val matchedRows: Int,
    val page: Int,
    val size: Int,
) {
    companion object {
        fun from(page: CsvViewerPage): CsvPageResponse {
            val rows: ArrayList<CsvRowResponse> = ArrayList(page.rows.size)
            for (row: CsvViewerRow in page.rows) {
                rows.add(CsvRowResponse.from(row))
            }
            return CsvPageResponse(
                header = page.header,
                rows = rows,
                totalRows = page.totalRows,
                loadedRows = page.loadedRows,
                skippedRows = page.skippedRows,
                matchedRows = page.matchedRows,
                page = page.page,
                size = page.size,
            )
        }
    }
}
