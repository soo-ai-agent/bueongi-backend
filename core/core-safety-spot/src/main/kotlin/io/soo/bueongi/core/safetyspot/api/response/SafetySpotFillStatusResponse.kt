package io.soo.bueongi.core.safetyspot.api.response

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill

data class SafetySpotFillStatusResponse(
    val type: SafetySpotType,
    val label: String,
    // 서버에 그 원천의 인증키가 있는지.
    val enabled: Boolean,
    val nationwideOnly: Boolean,
    val fills: List<SafetySpotFillProgressResponse>,
) {
    companion object {
        fun from(
            type: SafetySpotType,
            enabled: Boolean,
            nationwideOnly: Boolean,
            fillList: List<SafetySpotFill>,
        ): SafetySpotFillStatusResponse {
            return SafetySpotFillStatusResponse(
                type = type,
                label = type.label,
                enabled = enabled,
                nationwideOnly = nationwideOnly,
                fills = SafetySpotFillProgressResponse.from(fillList),
            )
        }
    }
}
