package io.soo.bueongi.core.admin.safetyspot.domain.upload.service

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvReadResult
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.reader.SafetySpotCsv
import io.soo.bueongi.core.admin.safetyspot.domain.upload.error.EmptySafetySpotUploadException
import io.soo.bueongi.core.enums.SafetySpotType
import org.springframework.stereotype.Component

@Component
class UploadCsvReader {
    fun read(type: SafetySpotType, csvBytes: ByteArray): SafetySpotCsvReadResult {
        val result: SafetySpotCsvReadResult = SafetySpotCsv.open(csvBytes, type).readPoints()
        if (result.points.isEmpty()) {
            throw EmptySafetySpotUploadException(received = result.received)
        }
        return result
    }
}
