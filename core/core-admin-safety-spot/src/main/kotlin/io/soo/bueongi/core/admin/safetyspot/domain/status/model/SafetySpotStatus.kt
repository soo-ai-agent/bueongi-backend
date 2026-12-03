package io.soo.bueongi.core.admin.safetyspot.domain.status.model

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotOriginCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotRefreshRecord

data class SafetySpotStatus(
    val type: SafetySpotType,
    val fileCount: Int,
    val apiCount: Int,
    val lastRefreshAtMs: Long?,
    val lastRefreshCount: Int?,
) {
    val loadedCount: Int
        get() {
            return fileCount + apiCount
        }

    companion object {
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
