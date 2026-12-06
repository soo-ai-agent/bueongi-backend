package io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.service

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.reader.SafetySpotCsv
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerPage
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerPageRange
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerRow
import org.springframework.stereotype.Component

@Component
class CsvViewerPageCalculator {
    fun calculate(csv: SafetySpotCsv, range: CsvViewerPageRange, skippedOnly: Boolean, keyword: String): CsvViewerPage {
        val rowsOnPage: ArrayList<CsvViewerRow> = ArrayList()
        var loadedRows: Int = 0
        var skippedRows: Int = 0
        var matchedRows: Int = 0
        for (index in csv.rows.indices) {
            val cells: List<String> = csv.rows[index]
            val result: SafetySpotCsvRowResult = csv.judge(cells)
            when (result) {
                is SafetySpotCsvRowResult.Loaded -> loadedRows++
                is SafetySpotCsvRowResult.Skipped -> skippedRows++
            }
            if (!isMatched(cells, result, skippedOnly, keyword)) {
                continue
            }
            if (range.isOnPage(matchedRows)) {
                rowsOnPage.add(CsvViewerRow(rowNumber = index + 1, cells = cells, result = result))
            }
            matchedRows++
        }
        return CsvViewerPage(
            header = csv.header,
            rows = rowsOnPage,
            totalRows = csv.rows.size,
            loadedRows = loadedRows,
            skippedRows = skippedRows,
            matchedRows = matchedRows,
            page = range.page,
            size = range.size,
        )
    }

    private fun isMatched(cells: List<String>, result: SafetySpotCsvRowResult, skippedOnly: Boolean, keyword: String): Boolean {
        if (skippedOnly && result !is SafetySpotCsvRowResult.Skipped) {
            return false
        }
        if (keyword.isBlank()) {
            return true
        }
        val rowText: String = cells.joinToString(" ")
        return rowText.contains(keyword, ignoreCase = true)
    }
}
