package io.soo.bueongi.core.admin.safetyspot.domain.csvfile.model

data class CsvPage(
    val header: List<String>,
    val rows: List<CsvRow>,
    val totalRows: Int,
    val loadedRows: Int,
    val skippedRows: Int,
    val matchedRows: Int,
    val page: Int,
    val size: Int,
)
