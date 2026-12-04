package io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.implement

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.reader.SafetySpotCsv
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerPage
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerRow

class CsvViewerPageBuilder(
    private val page: Int,
    private val size: Int,
    private val skippedOnly: Boolean,
    private val keyword: String,
) {
    private val rows: ArrayList<CsvViewerRow> = ArrayList()
    private var totalRows: Int = 0
    private var loadedRows: Int = 0
    private var skippedRows: Int = 0
    private var matchedRows: Int = 0

    fun read(csv: SafetySpotCsv): CsvViewerPage {
        for (index in csv.rows.indices) {
            val row: List<String> = csv.rows[index]
            add(rowNumber = index + 1, cells = row, result = csv.judge(row))
        }
        return build(csv.header)
    }

    fun add(rowNumber: Int, cells: List<String>, result: SafetySpotCsvRowResult) {
        countInWholeFile(result)
        if (!isMatched(cells, result)) {
            return
        }
        val matchedIndex: Int = matchedRows
        matchedRows++
        if (isOnPage(matchedIndex)) {
            rows.add(CsvViewerRow(rowNumber, cells, result))
        }
    }

    fun build(header: List<String>): CsvViewerPage {
        return CsvViewerPage(
            header = header,
            rows = rows.toList(),
            totalRows = totalRows,
            loadedRows = loadedRows,
            skippedRows = skippedRows,
            matchedRows = matchedRows,
            page = page,
            size = size,
        )
    }

    private fun countInWholeFile(result: SafetySpotCsvRowResult) {
        totalRows++
        when (result) {
            is SafetySpotCsvRowResult.Loaded -> loadedRows++
            is SafetySpotCsvRowResult.Skipped -> skippedRows++
        }
    }

    private fun isOnPage(matchedIndex: Int): Boolean {
        val firstOnPage: Int = page * size
        return matchedIndex >= firstOnPage && matchedIndex < firstOnPage + size
    }

    private fun isMatched(cells: List<String>, result: SafetySpotCsvRowResult): Boolean {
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
