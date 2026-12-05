package io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.service

import io.soo.bueongi.core.admin.safetyspot.api.response.CsvFileResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.CsvPageResponse
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.reader.SafetySpotCsv
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.error.InvalidCsvPageException
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.error.SafetySpotCsvFileNotFoundException
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.implement.CsvViewerPageBuilder
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerPage
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvFile
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvOrigin
import io.soo.bueongi.storage.db.core.safetyspot.file.store.SafetySpotCsvFileStore
import org.springframework.stereotype.Service

@Service
class CsvViewerService(
    private val fileStore: SafetySpotCsvFileStore,
) {
    fun list(): List<CsvFileResponse> {
        val files: List<SafetySpotCsvFile> = fileStore.list()
        return CsvFileResponse.from(files)
    }

    fun readPage(
        origin: SafetySpotCsvOrigin,
        name: String,
        page: Int,
        size: Int,
        skippedOnly: Boolean,
        keyword: String,
    ): CsvPageResponse {
        if (page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
            throw InvalidCsvPageException(page, size, MAX_PAGE_SIZE)
        }
        val file: SafetySpotCsvFile? = fileStore.find(origin, name)
        if (file == null) {
            throw SafetySpotCsvFileNotFoundException(name)
        }
        val bytes: ByteArray = fileStore.read(file)
        val csv: SafetySpotCsv = SafetySpotCsv.open(bytes, file.type)
        val csvPage: CsvViewerPage = CsvViewerPageBuilder(page, size, skippedOnly, keyword).read(csv)
        return CsvPageResponse.from(csvPage)
    }

    private companion object {
        const val MAX_PAGE_SIZE: Int = 200
    }
}
