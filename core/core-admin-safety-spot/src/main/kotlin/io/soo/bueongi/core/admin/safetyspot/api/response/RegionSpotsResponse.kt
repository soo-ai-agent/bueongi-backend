package io.soo.bueongi.core.admin.safetyspot.api.response

import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusRegionSpots
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

data class RegionSpotsResponse(
    val code: String,
    val name: String,
    val sido: String,
    val total: Int,
    val returned: Int,
    val spots: List<RegionSpotResponse>,
) {
    companion object {
        fun from(found: StatusRegionSpots): RegionSpotsResponse {
            val spots: ArrayList<RegionSpotResponse> = ArrayList(found.spots.size)
            for (point: SafetySpotPoint in found.spots) {
                spots.add(RegionSpotResponse.from(point))
            }
            return RegionSpotsResponse(
                code = found.code,
                name = found.name,
                sido = found.sido,
                total = found.total,
                returned = spots.size,
                spots = spots,
            )
        }
    }
}
