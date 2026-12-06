package io.soo.bueongi.core.admin.safetyspot.domain.upload.service

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotWriter
import io.soo.bueongi.storage.db.core.safetyspot.file.store.SafetySpotUploadStore
import org.springframework.stereotype.Component

@Component
class UploadAppender(
    private val uploadStore: SafetySpotUploadStore,
    private val safetySpotWriter: SafetySpotWriter,
) {
    fun append(type: SafetySpotType, points: List<SafetySpotPoint>, csvBytes: ByteArray) {
        // 원본은 DB 를 바꾼 뒤에 저장한다. 교체가 실패해도 CSV 보기 화면이 DB 와 어긋나지 않는다.
        safetySpotWriter.replaceUpload(type, points)
        uploadStore.saveOriginal(type, csvBytes)
    }
}
