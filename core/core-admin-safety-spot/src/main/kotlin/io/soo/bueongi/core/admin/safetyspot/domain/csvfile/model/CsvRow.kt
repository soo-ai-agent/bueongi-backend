package io.soo.bueongi.core.admin.safetyspot.domain.csvfile.model

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowResult

data class CsvRow(
    val rowNumber: Int,
    val cells: List<String>,
    val result: CsvRowResult,
)
