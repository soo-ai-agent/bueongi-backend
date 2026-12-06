package io.soo.bueongi.core.safetyspot.api.response

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.domain.fill.model.SafetySpotFillStatus

data class SafetySpotFillStatusResponse(
    val type: SafetySpotType,
    val label: String,
    // 서버에 그 원천의 인증키가 있는지.
    val enabled: Boolean,
    val nationwideOnly: Boolean,
    val fills: List<SafetySpotFillProgressResponse>,
) {
    companion object {
        fun from(status: SafetySpotFillStatus): SafetySpotFillStatusResponse {
            return SafetySpotFillStatusResponse(
                type = status.source.type,
                label = status.source.type.label,
                enabled = status.source.enabled,
                nationwideOnly = status.source.nationwideOnly,
                fills = SafetySpotFillProgressResponse.from(status.fills),
            )
        }

        fun from(statuses: List<SafetySpotFillStatus>): List<SafetySpotFillStatusResponse> {
            val responses: ArrayList<SafetySpotFillStatusResponse> = ArrayList(statuses.size)
            for (status in statuses) {
                responses.add(from(status))
            }
            return responses
        }
    }
}
