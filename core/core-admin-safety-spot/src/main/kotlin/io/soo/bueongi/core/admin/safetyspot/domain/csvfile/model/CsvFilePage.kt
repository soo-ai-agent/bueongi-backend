package io.soo.bueongi.core.admin.safetyspot.domain.csvfile.model

data class CsvFilePage(
    val header: List<String>,
    val rows: List<CsvFileRow>,
    val totalRows: Int,
    val loadedRows: Int,
    val skippedRows: Int,
    val matchedRows: Int,
    val page: Int,
    val size: Int,
)
