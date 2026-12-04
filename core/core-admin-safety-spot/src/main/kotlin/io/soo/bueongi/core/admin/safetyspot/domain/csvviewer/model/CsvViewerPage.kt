package io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model

data class CsvViewerPage(
    val header: List<String>,
    val rows: List<CsvViewerRow>,
    val totalRows: Int,
    val loadedRows: Int,
    val skippedRows: Int,
    val matchedRows: Int,
    val page: Int,
    val size: Int,
)
