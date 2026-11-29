package io.soo.bueongi.storage.db.core.safetyspot.common.model

// 한 종류의 마지막 업로드. replacedCount 는 그때 파일에서 읽어 넘긴 줄 수다.
data class SafetySpotRefreshRecord(
    val savedAtMs: Long,
    val replacedCount: Int,
)
