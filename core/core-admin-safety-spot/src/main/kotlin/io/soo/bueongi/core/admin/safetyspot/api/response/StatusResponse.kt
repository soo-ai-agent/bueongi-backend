package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusTypeSummary

data class StatusResponse(
    val safetySpots: List<StatusTypeSummary>,
) {
    companion object {
        fun from(safetySpots: List<StatusTypeSummary>): StatusResponse {
            return StatusResponse(safetySpots = safetySpots)
        }
    }
}
