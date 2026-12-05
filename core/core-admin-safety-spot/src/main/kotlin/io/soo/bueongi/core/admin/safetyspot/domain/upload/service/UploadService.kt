package io.soo.bueongi.core.admin.safetyspot.domain.upload.service

import io.soo.bueongi.core.admin.safetyspot.api.response.UploadResponse
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvReadResult
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.reader.SafetySpotCsv
import io.soo.bueongi.core.admin.safetyspot.domain.upload.error.EmptySafetySpotUploadException
import io.soo.bueongi.core.admin.safetyspot.domain.upload.implement.UploadRegionCodeFiller
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.RegionCodeFinder
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotWriter
import io.soo.bueongi.storage.db.core.safetyspot.file.store.SafetySpotUploadStore
import io.soo.bueongi.support.util.csv.unzipIfNeeded
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service

@Service
class UploadService(
    private val uploadStore: SafetySpotUploadStore,
    private val safetySpotWriter: SafetySpotWriter,
    private val regionCodeFinder: RegionCodeFinder,
) {
    private val log: Logger = LoggerFactory.getLogger(UploadService::class.java)

    fun upload(type: SafetySpotType, bytes: ByteArray): UploadResponse {
        val csvBytes: ByteArray = unzipIfNeeded(bytes)
        val result: SafetySpotCsvReadResult = SafetySpotCsv.open(csvBytes, type).readPoints()
        if (result.points.isEmpty()) {
            throw EmptySafetySpotUploadException(received = result.received)
        }
        val regionCodeFiller = UploadRegionCodeFiller(regionCodeFinder)
        val points: List<SafetySpotPoint> = regionCodeFiller.fill(result.points)

        // 원본은 DB 를 바꾼 뒤에 저장한다. 교체가 실패해도 CSV 보기 화면이 DB 와 어긋나지 않는다.
        safetySpotWriter.replaceUpload(type, points)
        uploadStore.saveOriginal(type, csvBytes)

        log.info(
            "시설 업로드 반영: type={}, coordSystem={}, received={}, saved={}, skipped={}",
            type.code,
            result.coordSystem.wireName,
            result.received,
            points.size,
            result.skipped,
        )
        return UploadResponse.from(type, result, saved = points.size)
    }
}
