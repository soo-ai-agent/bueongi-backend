package io.soo.bueongi.core.admin.safetyspot.domain.status.model

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotOriginCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotRefreshRecord

// lastRefresh* 는 그 종류의 갱신 기록이 아직 없으면 null 이다.
data class SafetySpotStatus(
    val type: SafetySpotType,
    /** CSV 업로드 출처의 수. */
    val fileCount: Int,
    /** 외부 API 지역 수집 출처의 수. */
    val apiCount: Int,
    val lastRefreshAtMs: Long?,
    val lastRefreshCount: Int?,
) {
    val loadedCount: Int
        get() {
            return fileCount + apiCount
        }

    companion object {
        // lastUpload 가 null 이면 그 종류를 아직 올린 적이 없다.
        fun from(type: SafetySpotType, count: SafetySpotOriginCount, lastUpload: SafetySpotRefreshRecord?): SafetySpotStatus {
            if (lastUpload == null) {
                return SafetySpotStatus(type, count.fileCount, count.apiCount, lastRefreshAtMs = null, lastRefreshCount = null)
            }
            return SafetySpotStatus(
                type = type,
                fileCount = count.fileCount,
                apiCount = count.apiCount,
                lastRefreshAtMs = lastUpload.savedAtMs,
                lastRefreshCount = lastUpload.replacedCount,
            )
        }
    }
}
