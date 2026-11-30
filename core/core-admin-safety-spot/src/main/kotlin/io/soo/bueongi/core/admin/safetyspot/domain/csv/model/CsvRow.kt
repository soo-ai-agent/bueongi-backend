package io.soo.bueongi.core.admin.safetyspot.domain.csv.model

data class CsvRow(
    val rowNumber: Int,
    val cells: List<String>,
    val result: CsvRowResult,
)
