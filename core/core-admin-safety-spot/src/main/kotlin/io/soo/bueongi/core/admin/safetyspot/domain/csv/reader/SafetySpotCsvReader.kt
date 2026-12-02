package io.soo.bueongi.core.admin.safetyspot.domain.csv.reader

import io.soo.bueongi.core.admin.safetyspot.domain.csv.format.CsvColumns
import io.soo.bueongi.core.admin.safetyspot.domain.csv.format.SafetySpotCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowLoaded
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCsvReadResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.parser.CsvTable
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import org.springframework.stereotype.Component

@Component
class SafetySpotCsvReader {
    fun read(bytes: ByteArray, type: SafetySpotType): SafetySpotCsvReadResult {
        val format: SafetySpotCsvFormat = SafetySpotCsvFormat.forType(type)
        val table: CsvTable = CsvTable.read(bytes)
        val columns: CsvColumns = format.findColumns(table)
        val points: ArrayList<SafetySpotPoint> = ArrayList()
        for (row in table.rows) {
            val result: CsvRowResult = format.readRow(row, columns)
            if (result is CsvRowLoaded) {
                points.add(result.point)
            }
        }
        return SafetySpotCsvReadResult(columns.coordSystem, received = table.rows.size, points = points)
    }
}
