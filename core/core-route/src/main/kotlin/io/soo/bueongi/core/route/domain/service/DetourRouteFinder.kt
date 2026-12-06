package io.soo.bueongi.core.route.domain.service

import io.soo.bueongi.core.route.domain.model.RouteCandidate
import io.soo.bueongi.core.route.domain.model.SafetyPreference
import io.soo.bueongi.core.route.domain.safety.model.SafetySpotCluster
import io.soo.bueongi.core.route.domain.safety.service.SafetySpotWaypointPlanner
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import org.springframework.stereotype.Component

@Component
class DetourRouteFinder(
    private val routeFinder: RouteFinder,
    private val waypointPlanner: SafetySpotWaypointPlanner,
) {
    // 안심시설에 들르는 길은 그만큼 더 걷게 된다. 얼마나 더 걷게 할지는 사용자의 안전 선호가 정한다.
    fun list(
        origin: GeoPoint,
        destination: GeoPoint,
        destinationName: String,
        safetyPreference: SafetyPreference,
        baseRoutes: List<RouteCandidate>,
    ): List<RouteCandidate> {
        val firstRoute: RouteCandidate? = baseRoutes.firstOrNull()
        if (firstRoute == null) {
            return emptyList()
        }
        val clusters: List<SafetySpotCluster> = waypointPlanner.cluster(firstRoute.path)
        val waypointPlans: List<List<GeoPoint>> = waypointPlanner.pick(origin, destination, clusters)
        val maxDistanceMeters: Double = maxDetourDistanceMeters(safetyPreference, baseRoutes)

        // 안심시설 뭉치에 들렀다 가는 길을 계획마다 지도에 묻고, 한도를 넘게 돌아가는 길은 버린다.
        val detourRoutes: ArrayList<RouteCandidate> = ArrayList()
        for (waypoints in waypointPlans) {
            val detourRoute: RouteCandidate? = routeFinder.findVia(origin, destination, destinationName, waypoints)
            if (detourRoute == null) {
                continue
            }
            if (detourRoute.distanceMeters > maxDistanceMeters) {
                continue
            }
            detourRoutes.add(detourRoute.copy(isDetour = true))
        }
        return detourRoutes
    }

    // 허용 한도는 기본 경로 중 최단거리의 +20%(균형)·+35%(안전)·+60%(최대안전).
    private fun maxDetourDistanceMeters(safetyPreference: SafetyPreference, baseRoutes: List<RouteCandidate>): Double {
        val detourBudgetRatio: Double = DETOUR_DISTANCE_BUDGETS.getValue(safetyPreference)
        val shortestDistanceMeters: Double = baseRoutes.minOf { it.distanceMeters }
        return shortestDistanceMeters * (1 + detourBudgetRatio)
    }

    private companion object {
        val DETOUR_DISTANCE_BUDGETS: Map<SafetyPreference, Double> =
            mapOf(
                SafetyPreference.BALANCED to 0.2,
                SafetyPreference.SAFE to 0.35,
                SafetyPreference.SAFEST to 0.6,
            )
    }
}
