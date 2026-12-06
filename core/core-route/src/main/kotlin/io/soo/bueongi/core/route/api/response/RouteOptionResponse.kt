package io.soo.bueongi.core.route.api.response

import com.fasterxml.jackson.annotation.JsonInclude
import io.soo.bueongi.core.enums.RouteType
import io.soo.bueongi.core.route.domain.marker.model.SafetySpotPoi
import io.soo.bueongi.core.route.domain.model.NavigationStep
import io.soo.bueongi.core.route.domain.model.RouteCandidate
import io.soo.bueongi.core.route.domain.model.RouteOptionResult
import io.soo.bueongi.core.route.domain.model.RouteTag
import io.soo.bueongi.core.route.domain.safety.model.SafetyScore
import io.soo.bueongi.core.route.domain.safety.model.SafetyScoreDetail
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.support.util.formatDistance

@JsonInclude(JsonInclude.Include.NON_NULL)
data class RouteOptionResponse(
    val id: String,
    val name: String,
    val time: String,
    val dist: String,
    val desc: String,
    val tags: List<RouteTag>,
    val type: RouteType,
    val path: List<GeoPoint>? = null,
    val steps: List<NavigationStep>? = null,
    val score: Int? = null,
    val markers: List<SafetySpotPoi>? = null,
    val scoreDetail: SafetyScoreDetail? = null,
    val source: DataSourceResponse? = null,
) {
    companion object {
        fun from(result: RouteOptionResult): RouteOptionResponse {
            val candidate: RouteCandidate = result.candidate
            val score: SafetyScore = result.score
            return RouteOptionResponse(
                id = result.id,
                name = result.name,
                time = "${candidate.timeMinutes}분",
                dist = formatDistance(candidate.distanceMeters),
                desc = score.describe(),
                tags = result.tags,
                type = result.type,
                path = candidate.path,
                steps = candidate.steps,
                score = score.score,
                markers = result.markers,
                scoreDetail = score.scoreDetail,
                source = DataSourceResponse.LIVE,
            )
        }

        fun from(results: List<RouteOptionResult>): List<RouteOptionResponse> {
            val responses: ArrayList<RouteOptionResponse> = ArrayList(results.size)
            for (result in results) {
                responses.add(from(result))
            }
            return responses
        }
    }
}
