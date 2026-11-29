package io.soo.bueongi.storage.db.core.safetyspot.file.model

data class CsvRow(
    val rowNumber: Int,
    val cells: List<String>,
    val result: CsvRowResult,
)
