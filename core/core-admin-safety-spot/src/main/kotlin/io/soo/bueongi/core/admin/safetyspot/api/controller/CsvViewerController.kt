package io.soo.bueongi.core.admin.safetyspot.api.controller

import io.soo.bueongi.core.admin.safetyspot.api.response.CsvFileResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.CsvPageResponse
import io.soo.bueongi.core.admin.safetyspot.application.csvviewer.service.CsvViewerService
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerPage
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvFile
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvOrigin
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

@RestController
class CsvViewerController(
    private val csvViewerService: CsvViewerService,
) {
    @GetMapping("/api/admin/safety-spot-csv-files")
    fun list(): List<CsvFileResponse> {
        val files: List<SafetySpotCsvFile> = csvViewerService.list()
        return CsvFileResponse.from(files)
    }

    @GetMapping("/api/admin/safety-spot-csv-files/rows")
    fun readPage(
        @RequestParam origin: SafetySpotCsvOrigin,
        @RequestParam name: String,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "50") size: Int,
        @RequestParam(defaultValue = "false") skippedOnly: Boolean,
        @RequestParam(defaultValue = "") keyword: String,
    ): CsvPageResponse {
        val csvPage: CsvViewerPage = csvViewerService.readPage(origin, name, page, size, skippedOnly, keyword)
        return CsvPageResponse.from(csvPage)
    }
}
