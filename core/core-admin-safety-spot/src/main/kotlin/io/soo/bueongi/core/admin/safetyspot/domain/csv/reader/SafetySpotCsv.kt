package io.soo.bueongi.core.admin.safetyspot.domain.csv.reader

import io.soo.bueongi.core.admin.safetyspot.domain.csv.format.CsvColumns
import io.soo.bueongi.core.admin.safetyspot.domain.csv.format.SafetySpotCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowLoaded
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCsvReadResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.parser.CsvTable
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

// 시설 CSV 하나를 연 것. 업로드와 관리자 CSV 보기가 이것 하나로 읽는다 —
// 화면의 적재, 빠짐이 실제 업로드 결과와 같아야 한다.
class SafetySpotCsv private constructor(
    val header: List<String>,
    val rows: List<List<String>>,
    private val format: SafetySpotCsvFormat,
    private val columns: CsvColumns,
) {
    fun judge(row: List<String>): CsvRowResult {
        return format.readRow(row, columns)
    }

    fun readPoints(): SafetySpotCsvReadResult {
        val points: ArrayList<SafetySpotPoint> = ArrayList()
        for (row in rows) {
            val result: CsvRowResult = judge(row)
            if (result is CsvRowLoaded) {
                points.add(result.point)
            }
        }
        return SafetySpotCsvReadResult(columns.coordSystem, received = rows.size, points = points)
    }

    companion object {
        fun open(bytes: ByteArray, type: SafetySpotType): SafetySpotCsv {
            val format: SafetySpotCsvFormat = SafetySpotCsvFormat.forType(type)
            val table: CsvTable = CsvTable.read(bytes)
            val columns: CsvColumns = format.findColumns(table)
            return SafetySpotCsv(table.header, table.rows, format, columns)
        }
    }
}
