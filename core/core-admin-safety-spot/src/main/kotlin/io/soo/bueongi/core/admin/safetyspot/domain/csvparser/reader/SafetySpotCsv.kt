package io.soo.bueongi.core.admin.safetyspot.domain.csvparser.reader

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.format.SafetySpotCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.format.csvFormatOf
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvReadResult
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.support.util.csv.CsvTable

class SafetySpotCsv private constructor(
    private val table: CsvTable,
    private val format: SafetySpotCsvFormat,
) {
    val header: List<String> = table.header
    val rows: List<List<String>> = table.rows

    fun judge(row: List<String>): SafetySpotCsvRowResult {
        return format.readRow(table, row)
    }

    fun readPoints(): SafetySpotCsvReadResult {
        val points: ArrayList<SafetySpotPoint> = ArrayList()
        for (row in rows) {
            val result: SafetySpotCsvRowResult = judge(row)
            if (result is SafetySpotCsvRowResult.Loaded) {
                points.add(result.point)
            }
        }
        return SafetySpotCsvReadResult(format.coordSystemOf(table), received = rows.size, points = points)
    }

    companion object {
        fun open(bytes: ByteArray, type: SafetySpotType): SafetySpotCsv {
            return SafetySpotCsv(CsvTable.read(bytes), csvFormatOf(type))
        }
    }
}
