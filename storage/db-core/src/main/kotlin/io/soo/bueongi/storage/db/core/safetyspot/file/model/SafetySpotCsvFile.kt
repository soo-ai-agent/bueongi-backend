package io.soo.bueongi.storage.db.core.safetyspot.file.model

import io.soo.bueongi.core.enums.SafetySpotType
import java.io.File

data class SafetySpotCsvFile(
    val origin: SafetySpotCsvOrigin,
    val type: SafetySpotType,
    val name: String,
    val sizeBytes: Long,
    val modifiedAtMs: Long,
    /** false 면 서버가 이 파일을 읽지 않는다 — 보관용 원본이고 적재는 관리자 업로드로 한다. */
    val isReadByServer: Boolean,
    val isReplacedByUpload: Boolean,
    internal val file: File,
) {
    fun isSame(origin: SafetySpotCsvOrigin, name: String): Boolean {
        return this.origin == origin && this.name == name
    }
}
