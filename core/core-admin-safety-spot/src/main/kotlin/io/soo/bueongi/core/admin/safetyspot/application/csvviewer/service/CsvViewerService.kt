package io.soo.bueongi.core.admin.safetyspot.application.csvviewer.service

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.reader.SafetySpotCsv
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerPage
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerPageRange
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.service.CsvFileFinder
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.service.CsvViewerPageCalculator
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvFile
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvOrigin
import org.springframework.stereotype.Service

@Service
class CsvViewerService(
    private val csvFileFinder: CsvFileFinder,
    private val csvViewerPageCalculator: CsvViewerPageCalculator,
) {
    fun list(): List<SafetySpotCsvFile> {
        return csvFileFinder.list()
    }

    fun readPage(
        origin: SafetySpotCsvOrigin,
        name: String,
        page: Int,
        size: Int,
        skippedOnly: Boolean,
        keyword: String,
    ): CsvViewerPage {
        // 쪽 범위를 파일보다 먼저 확인한다. 쪽 범위가 틀린 요청은 파일이 없어도 쪽 범위 오류로 답한다.
        val range: CsvViewerPageRange = CsvViewerPageRange(page, size)
        val csv: SafetySpotCsv = csvFileFinder.get(origin, name)
        return csvViewerPageCalculator.calculate(csv, range, skippedOnly, keyword)
    }
}
