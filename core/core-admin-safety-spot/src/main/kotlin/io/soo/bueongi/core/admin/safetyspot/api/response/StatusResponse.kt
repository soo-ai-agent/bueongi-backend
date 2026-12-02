package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.status.model.SafetySpotStatus

data class StatusResponse(
    val safetySpots: List<SafetySpotStatus>,
) {
    companion object {
        fun from(safetySpots: List<SafetySpotStatus>): StatusResponse {
            return StatusResponse(safetySpots = safetySpots)
        }
    }
}
