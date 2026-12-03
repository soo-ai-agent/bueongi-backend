package io.soo.bueongi.core.admin.safetyspot.domain.csv.reader

import io.soo.bueongi.core.admin.safetyspot.domain.csv.format.SafetySpotCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csv.format.csvFormatOf
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCsvReadResult
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.support.util.csv.CsvTable

// 시설 CSV 하나를 연 것. 업로드와 관리자 CSV 보기가 이것 하나로 읽는다 —
// 화면의 적재, 빠짐이 실제 업로드 결과와 같아야 한다.
class SafetySpotCsv private constructor(
    private val table: CsvTable,
    private val format: SafetySpotCsvFormat,
) {
    val header: List<String> = table.header
    val rows: List<List<String>> = table.rows

    fun judge(row: List<String>): CsvRowResult {
        return format.readRow(table, row)
    }

    fun readPoints(): SafetySpotCsvReadResult {
        val points: ArrayList<SafetySpotPoint> = ArrayList()
        for (row in rows) {
            val result: CsvRowResult = judge(row)
            if (result is CsvRowResult.Loaded) {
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
