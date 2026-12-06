package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusTypeSummary

data class StatusResponse(
    val safetySpots: List<StatusTypeResponse>,
) {
    companion object {
        fun from(summaries: List<StatusTypeSummary>): StatusResponse {
            val safetySpots: ArrayList<StatusTypeResponse> = ArrayList(summaries.size)
            for (summary in summaries) {
                safetySpots.add(StatusTypeResponse.from(summary))
            }
            return StatusResponse(safetySpots = safetySpots)
        }
    }
}
