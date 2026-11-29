package io.soo.bueongi.core.safetyspot.api.response

import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill
import java.time.Instant

data class SafetySpotFillProgressResponse(
    val scope: String,
    val nextPage: Int,
    // 원천이 전체 건수를 알려 주지 않으면 null 이다.
    val totalPages: Int?,
    val callCount: Int,
    val receivedCount: Int,
    val savedCount: Int,
    val completed: Boolean,
    val updatedAt: Instant,
) {
    companion object {
        fun from(fill: SafetySpotFill): SafetySpotFillProgressResponse {
            return SafetySpotFillProgressResponse(
                scope = fill.scope,
                nextPage = fill.nextPage,
                totalPages = fill.totalPages,
                callCount = fill.callCount,
                receivedCount = fill.receivedCount,
                savedCount = fill.savedCount,
                completed = fill.completed,
                updatedAt = fill.updatedAt,
            )
        }

        fun from(fillList: List<SafetySpotFill>): List<SafetySpotFillProgressResponse> {
            val responses: ArrayList<SafetySpotFillProgressResponse> = ArrayList(fillList.size)
            for (fill in fillList) {
                responses.add(from(fill))
            }
            return responses
        }
    }
}
