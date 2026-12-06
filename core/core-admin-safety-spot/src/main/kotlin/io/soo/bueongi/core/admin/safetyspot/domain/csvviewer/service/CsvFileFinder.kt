package io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.service

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.reader.SafetySpotCsv
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.error.SafetySpotCsvFileNotFoundException
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvFile
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvOrigin
import io.soo.bueongi.storage.db.core.safetyspot.file.store.SafetySpotCsvFileStore
import org.springframework.stereotype.Component

@Component
class CsvFileFinder(
    private val fileStore: SafetySpotCsvFileStore,
) {
    fun list(): List<SafetySpotCsvFile> {
        return fileStore.list()
    }

    fun get(origin: SafetySpotCsvOrigin, name: String): SafetySpotCsv {
        val file: SafetySpotCsvFile? = fileStore.find(origin, name)
        if (file == null) {
            throw SafetySpotCsvFileNotFoundException(name)
        }
        val bytes: ByteArray = fileStore.read(file)
        return SafetySpotCsv.open(bytes, file.type)
    }
}
