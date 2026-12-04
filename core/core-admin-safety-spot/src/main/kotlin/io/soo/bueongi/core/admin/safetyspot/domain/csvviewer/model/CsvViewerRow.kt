package io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvRowResult

data class CsvViewerRow(
    val rowNumber: Int,
    val cells: List<String>,
    val result: SafetySpotCsvRowResult,
)
