package io.soo.bueongi.core.admin.safetyspot.domain.csvfile.service

import io.soo.bueongi.core.admin.safetyspot.api.response.CsvFileResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.CsvPageResponse
import io.soo.bueongi.core.admin.safetyspot.domain.csvfile.implement.CsvPageReader
import io.soo.bueongi.core.admin.safetyspot.domain.csvfile.model.CsvPage
import io.soo.bueongi.core.admin.safetyspot.domain.error.InvalidCsvPageException
import io.soo.bueongi.core.admin.safetyspot.domain.error.SafetySpotCsvFileNotFoundException
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvFile
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvOrigin
import io.soo.bueongi.storage.db.core.safetyspot.file.store.SafetySpotCsvFileStore
import org.springframework.stereotype.Service

@Service
class CsvFileService(
    private val fileStore: SafetySpotCsvFileStore,
    private val pageReader: CsvPageReader,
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
        val file: SafetySpotCsvFile = getListedFile(origin, name)
        val bytes: ByteArray = fileStore.read(file)
        val csvPage: CsvPage = pageReader.read(bytes, file.type, page, size, skippedOnly, keyword)
        return CsvPageResponse.from(csvPage)
    }

    // 목록에 있는 파일만 연다 — 요청 값으로 경로를 만들지 않아야 data 밖 파일(../ 등)을 열 수 없다.
    private fun getListedFile(origin: SafetySpotCsvOrigin, name: String): SafetySpotCsvFile {
        for (file in fileStore.list()) {
            if (file.origin == origin && file.name == name) {
                return file
            }
        }
        throw SafetySpotCsvFileNotFoundException(name)
    }

    private companion object {
        const val MAX_PAGE_SIZE: Int = 200
    }
}
