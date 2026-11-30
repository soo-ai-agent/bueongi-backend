package io.soo.bueongi.core.admin.safetyspot.domain.csv.service

import io.soo.bueongi.core.admin.safetyspot.api.response.SafetySpotUploadResponse
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCsvReadResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.unzipIfNeeded
import io.soo.bueongi.core.admin.safetyspot.domain.error.EmptySafetySpotUploadException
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

    fun upload(type: SafetySpotType, bytes: ByteArray): SafetySpotUploadResponse {
        // 1. CSV 를 시설 목록으로 읽는다
        val csvBytes: ByteArray = unzipIfNeeded(bytes)
        val format: SafetySpotCsvFormat = SafetySpotCsvFormat.forType(type)
        val result: SafetySpotCsvReadResult = reader.readPoints(csvBytes, format)
        if (result.points.isEmpty()) {
            throw EmptySafetySpotUploadException(received = result.received)
        }

        // 2. 지역 코드가 빈 시설은 좌표로 채운다
        val points: List<SafetySpotPoint> = CellRegionCodeFinder(regionCodeFinder).fillMissing(result.points)

        // 3. DB 를 바꾼다. 실패하면 DB 도 원본 파일도 올리기 전 그대로 남는다
        safetySpotWriter.replaceUpload(type, points)

        // 4. 관리자 CSV 보기에 쓸 원본을 남긴다. DB 를 바꾼 뒤에 두어야 보기 화면이 DB 와 어긋나지 않는다
        uploadStore.saveOriginal(type, csvBytes)

        log.info(
            "시설 업로드 반영: type={}, coordSystem={}, received={}, saved={}, skipped={}",
            type.code,
            result.coordSystem.wireName,
            result.received,
            points.size,
            result.skipped,
        )
        return SafetySpotUploadResponse.from(type, result, saved = points.size)
    }
}
