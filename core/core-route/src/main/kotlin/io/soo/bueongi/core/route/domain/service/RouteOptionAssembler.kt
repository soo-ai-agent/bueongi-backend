package io.soo.bueongi.core.route.domain.service

import io.soo.bueongi.core.route.domain.marker.model.SafetySpotPoi
import io.soo.bueongi.core.route.domain.marker.service.RouteMarkerBuilder
import io.soo.bueongi.core.route.domain.model.RouteCandidate
import io.soo.bueongi.core.route.domain.model.RouteOptionResult
import io.soo.bueongi.core.route.domain.model.RouteTag
import io.soo.bueongi.core.route.domain.model.RouteTagVariant
import io.soo.bueongi.core.route.domain.model.ScoredRoute
import io.soo.bueongi.core.route.domain.safety.model.SafetyScoreDetail
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import org.springframework.stereotype.Component

@Component
class RouteOptionAssembler(
    private val markerBuilder: RouteMarkerBuilder,
    private val routeTypeCatalog: RouteTypeCatalog,
) {
    internal fun assemble(scoredRoutes: List<ScoredRoute>, origin: GeoPoint, destination: GeoPoint): List<RouteOptionResult> {
        val ordered: List<ScoredRoute> = scoredRoutes.sortedByDescending { it.score.rank }
        val results: ArrayList<RouteOptionResult> = ArrayList(ordered.size)
        for ((index, scoredRoute) in ordered.withIndex()) {
            val candidate: RouteCandidate = scoredRoute.candidate
            val name: String = routeTypeCatalog.displayOf(scoredRoute.type).scoredName
            val tags: List<RouteTag> = buildTags(scoredRoute)
            val markers: List<SafetySpotPoi> = markerBuilder.build(origin, destination, candidate.path)
            val result: RouteOptionResult =
                RouteOptionResult(
                    id = "tmap-${candidate.searchOption}-$index",
                    name = name,
                    type = scoredRoute.type,
                    tags = tags,
                    candidate = candidate,
                    score = scoredRoute.score,
                    markers = markers,
                )
            results.add(result)
        }
        return results
    }

    private fun buildTags(scoredRoute: ScoredRoute): List<RouteTag> {
        val tags: ArrayList<RouteTag> = ArrayList(routeTypeCatalog.displayOf(scoredRoute.type).signatureTags)
        val scoreDetail: SafetyScoreDetail = scoredRoute.score.scoreDetail
        if (scoreDetail.cctvDensity >= TAG_CCTV_DENSITY_MIN_PER_KM) {
            tags.add(RouteTag("CCTV 많음", RouteTagVariant.MINT))
        }
        if (scoreDetail.lampDensity >= TAG_LAMP_DENSITY_MIN_PER_KM) {
            tags.add(RouteTag("밝은 길", RouteTagVariant.YELLOW))
        }
        if (scoreDetail.safehouseCount >= 1) {
            tags.add(RouteTag("안심지킴이집", RouteTagVariant.OUTLINE))
        }
        if (scoreDetail.policeCount >= 1) {
            tags.add(RouteTag("지구대 인접", RouteTagVariant.BLUE))
        }
        return tags
    }

    private companion object {
        const val TAG_CCTV_DENSITY_MIN_PER_KM: Double = 5.0
        const val TAG_LAMP_DENSITY_MIN_PER_KM: Double = 10.0
    }
}
