package io.soo.bueongi.core.admin.safetyspot.domain.csv.service

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvColumns
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvPage
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowLoaded
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvTable
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCsvReadResult
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import org.springframework.stereotype.Component

// CSV 파일을 시설 목록(업로드)이나 한 쪽 분량의 줄(관리자 CSV 보기)로 읽는다. 둘은 같은 행 판정을 쓴다.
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

    fun readPage(
        bytes: ByteArray,
        type: SafetySpotType,
        page: Int,
        size: Int,
        skippedOnly: Boolean,
        keyword: String,
    ): CsvPage {
        val format: SafetySpotCsvFormat = SafetySpotCsvFormat.forType(type)
        val table: CsvTable = CsvTable.read(bytes)
        val columns: CsvColumns = format.findColumns(table)

        val pageBuilder = CsvPageBuilder(page, size, skippedOnly, keyword)
        for (index in table.rows.indices) {
            val row: List<String> = table.rows[index]
            val result: CsvRowResult = format.readRow(row, columns)
            pageBuilder.add(rowNumber = index + 1, cells = row, result = result)
        }
        return pageBuilder.build(table.header)
    }
}
