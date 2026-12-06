package io.soo.bueongi.core.admin.safetyspot.application.upload.service

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvReadResult
import io.soo.bueongi.core.admin.safetyspot.domain.upload.model.UploadResult
import io.soo.bueongi.core.admin.safetyspot.domain.upload.service.UploadAppender
import io.soo.bueongi.core.admin.safetyspot.domain.upload.service.UploadCsvReader
import io.soo.bueongi.core.admin.safetyspot.domain.upload.service.UploadRegionCodeFiller
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.support.util.csv.unzipIfNeeded
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service

@Service
class UploadService(
    private val uploadCsvReader: UploadCsvReader,
    private val uploadRegionCodeFiller: UploadRegionCodeFiller,
    private val uploadAppender: UploadAppender,
) {
    private val log: Logger = LoggerFactory.getLogger(javaClass)

    fun upload(type: SafetySpotType, bytes: ByteArray): UploadResult {
        val csvBytes: ByteArray = unzipIfNeeded(bytes)
        val read: SafetySpotCsvReadResult = uploadCsvReader.read(type, csvBytes)
        val points: List<SafetySpotPoint> = uploadRegionCodeFiller.fill(read.points)
        uploadAppender.append(type, points, csvBytes)

        val result: UploadResult =
            UploadResult(
                type = type,
                coordSystem = read.coordSystem,
                received = read.received,
                saved = points.size,
                skipped = read.skipped,
            )
        log.info(
            "시설 업로드 반영: type={}, coordSystem={}, received={}, saved={}, skipped={}",
            result.type.code,
            result.coordSystem.wireName,
            result.received,
            result.saved,
            result.skipped,
        )
        return result
    }
}
