package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusTypeSummary
import io.soo.bueongi.core.enums.SafetySpotType

data class StatusTypeResponse(
    val type: SafetySpotType,
    val fileCount: Int,
    val apiCount: Int,
    // 그 종류를 업로드한 적이 없으면 null 이 가능함
    val lastRefreshAtMs: Long?,
    // 그 종류를 업로드한 적이 없으면 null 이 가능함
    val lastRefreshCount: Int?,
    val loadedCount: Int,
) {
    companion object {
        fun from(summary: StatusTypeSummary): StatusTypeResponse {
            return StatusTypeResponse(
                type = summary.type,
                fileCount = summary.fileCount,
                apiCount = summary.apiCount,
                lastRefreshAtMs = summary.lastRefreshAtMs,
                lastRefreshCount = summary.lastRefreshCount,
                loadedCount = summary.loadedCount,
            )
        }
    }
}
