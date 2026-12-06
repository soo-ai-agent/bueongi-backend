package io.soo.bueongi.core.safetyspot.api.response

import io.soo.bueongi.core.safetyspot.domain.nearby.model.NearbySafetySpotResult

data class NearbySafetySpotsResponse(
    val counts: List<NearbySafetySpotCountResponse>,
    val spots: List<NearbySafetySpotResponse>,
) {
    companion object {
        fun from(results: List<NearbySafetySpotResult>): NearbySafetySpotsResponse {
            val counts: ArrayList<NearbySafetySpotCountResponse> = ArrayList(results.size)
            val spots: ArrayList<NearbySafetySpotResponse> = ArrayList()
            for (result in results) {
                // NearbySafetySpotFinder 가 지도 마커로 내보내는 종류만 돌려준다.
                val wire: String = checkNotNull(result.type.markerWire)
                counts.add(NearbySafetySpotCountResponse(type = wire, count = result.count))
                for (point in result.closestSpots) {
                    spots.add(
                        NearbySafetySpotResponse(
                            type = wire,
                            lat = point.lat,
                            lng = point.lng,
                            // 경로 마커 직렬화와 같은 규칙 — 결측은 빈 값으로 메워 보낸다.
                            name = point.name ?: "",
                            address = point.address ?: "",
                            phone = point.phone ?: "",
                        ),
                    )
                }
            }
            return NearbySafetySpotsResponse(counts = counts, spots = spots)
        }
    }
}
