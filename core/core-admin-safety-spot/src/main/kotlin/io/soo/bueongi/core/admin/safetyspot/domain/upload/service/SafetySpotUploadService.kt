package io.soo.bueongi.core.admin.safetyspot.domain.upload.service

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCsvReadResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.parser.unzipIfNeeded
import io.soo.bueongi.core.admin.safetyspot.domain.csv.reader.SafetySpotCsvReader
import io.soo.bueongi.core.admin.safetyspot.domain.error.EmptySafetySpotUploadException
import io.soo.bueongi.core.admin.safetyspot.domain.upload.implement.RegionCodeFiller
import io.soo.bueongi.core.admin.safetyspot.domain.upload.model.SafetySpotUpload
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.RegionCodeFinder
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotWriter
import io.soo.bueongi.storage.db.core.safetyspot.file.store.SafetySpotUploadStore
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service

// 관리자가 올린 CSV 하나로 그 종류의 업로드 시설을 통째로 바꾼다.
@Service
class SafetySpotUploadService(
    private val reader: SafetySpotCsvReader,
    private val uploadStore: SafetySpotUploadStore,
    private val safetySpotWriter: SafetySpotWriter,
    private val regionCodeFinder: RegionCodeFinder,
) {
    private val log: Logger = LoggerFactory.getLogger(SafetySpotUploadService::class.java)

    // 원본은 DB 를 바꾼 뒤에 저장한다. DB 교체가 실패하면 원본도 올리기 전 그대로라, CSV 보기 화면이 DB 와 어긋나지 않는다.
    fun upload(type: SafetySpotType, bytes: ByteArray): SafetySpotUpload {
        val csvBytes: ByteArray = unzipIfNeeded(bytes)
        val result: SafetySpotCsvReadResult = reader.read(csvBytes, type)
        if (result.points.isEmpty()) {
            throw EmptySafetySpotUploadException(received = result.received)
        }
        val regionCodeFiller = RegionCodeFiller(regionCodeFinder)
        val points: List<SafetySpotPoint> = regionCodeFiller.fill(result.points)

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
        return SafetySpotUpload(
            type = type,
            coordSystem = result.coordSystem,
            received = result.received,
            saved = points.size,
            skipped = result.skipped,
        )
    }
}
