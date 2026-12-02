package io.soo.bueongi.core.admin.safetyspot.api.controller

import io.soo.bueongi.core.admin.safetyspot.api.response.SafetySpotCsvFileResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.SafetySpotCsvPageResponse
import io.soo.bueongi.core.admin.safetyspot.domain.csvfile.model.CsvPage
import io.soo.bueongi.core.admin.safetyspot.domain.csvfile.service.SafetySpotCsvFileService
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvFile
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvOrigin
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/admin/safety-spot-csv-files")
class SafetySpotCsvFileController(
    private val csvFileService: SafetySpotCsvFileService,
) {
    @GetMapping
    fun list(): List<SafetySpotCsvFileResponse> {
        val files: List<SafetySpotCsvFile> = csvFileService.list()
        return SafetySpotCsvFileResponse.from(files)
    }

    @GetMapping("/rows")
    fun readPage(
        @RequestParam origin: SafetySpotCsvOrigin,
        @RequestParam name: String,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "50") size: Int,
        @RequestParam(defaultValue = "false") skippedOnly: Boolean,
        @RequestParam(defaultValue = "") keyword: String,
    ): SafetySpotCsvPageResponse {
        val csvPage: CsvPage = csvFileService.readPage(origin, name, page, size, skippedOnly, keyword)
        return SafetySpotCsvPageResponse.from(csvPage)
    }
}
