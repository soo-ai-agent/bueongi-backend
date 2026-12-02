package io.soo.bueongi.core.admin.safetyspot.domain.csvfile.implement

import io.soo.bueongi.core.admin.safetyspot.domain.csv.format.CsvColumns
import io.soo.bueongi.core.admin.safetyspot.domain.csv.format.SafetySpotCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.parser.CsvTable
import io.soo.bueongi.core.admin.safetyspot.domain.csvfile.model.CsvPage
import io.soo.bueongi.core.enums.SafetySpotType
import org.springframework.stereotype.Component

// 행 판정은 업로드(SafetySpotCsvReader)와 같은 형식을 쓴다 — 화면의 적재·빠짐이 실제 업로드 결과와 같아야 한다.
@Component
class CsvPageReader {
    fun read(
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
