package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvFile
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvOrigin

data class CsvFileResponse(
    val origin: SafetySpotCsvOrigin,
    val type: SafetySpotType,
    val name: String,
    val sizeBytes: Long,
    val modifiedAtMs: Long,
    val readByServer: Boolean,
    val replacedByUpload: Boolean,
) {
    companion object {
        fun from(file: SafetySpotCsvFile): CsvFileResponse {
            return CsvFileResponse(
                origin = file.origin,
                type = file.type,
                name = file.name,
                sizeBytes = file.sizeBytes,
                modifiedAtMs = file.modifiedAtMs,
                readByServer = file.isReadByServer,
                replacedByUpload = file.isReplacedByUpload,
            )
        }

        fun from(files: List<SafetySpotCsvFile>): List<CsvFileResponse> {
            val responses: ArrayList<CsvFileResponse> = ArrayList(files.size)
            for (file in files) {
                responses.add(from(file))
            }
            return responses
        }
    }
}
