package io.soo.bueongi.core.admin.safetyspot.domain.csvfile.model

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCsvRowResult

data class CsvFileRow(
    val rowNumber: Int,
    val cells: List<String>,
    val result: SafetySpotCsvRowResult,
)
