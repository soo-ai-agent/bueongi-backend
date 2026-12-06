package io.soo.bueongi.core.safetyspot.api.response

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.domain.fill.model.SafetySpotFillResult

data class SafetySpotFillResponse(
    val type: SafetySpotType,
    val scope: String,
    val calls: Int,
    val received: Int,
    val saved: Int,
    val duplicated: Int,
    val nextPage: Int,
    // 원천이 전체 건수를 알려 주지 않으면 null 이다.
    val totalPages: Int?,
    val completed: Boolean,
) {
    companion object {
        fun from(result: SafetySpotFillResult): SafetySpotFillResponse {
            return SafetySpotFillResponse(
                type = result.fill.type,
                scope = result.fill.scope,
                calls = result.calls,
                received = result.received,
                saved = result.saved,
                duplicated = result.duplicated,
                nextPage = result.fill.nextPage,
                totalPages = result.fill.totalPages,
                completed = result.fill.completed,
            )
        }
    }
}
