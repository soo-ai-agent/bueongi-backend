package io.soo.bueongi.core.route.domain.service

import io.soo.bueongi.client.tmap.NavStep
import io.soo.bueongi.client.tmap.TmapCoord
import io.soo.bueongi.client.tmap.TmapRoute
import io.soo.bueongi.client.tmap.TmapRouteClient
import io.soo.bueongi.core.route.api.request.RouteRequest
import io.soo.bueongi.core.route.domain.model.NavigationStep
import io.soo.bueongi.core.route.domain.model.RouteCandidate
import io.soo.bueongi.core.route.domain.model.SafetyPreference
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import org.springframework.stereotype.Component

// 지도 공급자를 바꾸면 clients 모듈과 이 파일만 바뀐다.
@Component
class RouteFinder(
    private val tmapClient: TmapRouteClient,
) {
    fun find(query: RouteRequest): List<RouteCandidate> {
        val routeList: ArrayList<RouteCandidate> = ArrayList()
        for (searchOption in SEARCH_OPTIONS) {
            val route: RouteCandidate? = fetch(query, searchOption)
            if (route != null) {
                routeList.add(route)
            }
        }
        return routeList
    }

    // 안심시설에 들르는 길은 그만큼 더 걷게 된다. 얼마나 더 걷게 할지는 사용자의 안전 선호가 정한다.
    fun findSafer(
        query: RouteRequest,
        routeList: List<RouteCandidate>,
        waypointPlans: List<List<GeoPoint>>,
    ): List<RouteCandidate> {
        val maxDistanceMeters: Double = maxDetourDistanceMeters(query, routeList)

        // 안심시설 뭉치에 들렀다 가는 길을 계획마다 지도에 묻고, 한도를 넘게 돌아가는 길은 버린다.
        val saferRoutes: ArrayList<RouteCandidate> = ArrayList()
        for (waypoints in waypointPlans) {
            val saferRoute: RouteCandidate? = fetch(query, VIA_SEARCH_OPTION, waypoints)
            if (saferRoute == null) {
                continue
            }
            if (saferRoute.distanceMeters > maxDistanceMeters) {
                continue
            }
            saferRoutes.add(saferRoute.copy(isDetour = true))
        }
        return saferRoutes
    }

    // 허용 한도는 기본 경로 중 최단거리의 +20%(균형)·+35%(안전)·+60%(최대안전).
    private fun maxDetourDistanceMeters(query: RouteRequest, routeList: List<RouteCandidate>): Double {
        val detourBudgetRatio: Double = DETOUR_DISTANCE_BUDGETS.getValue(query.safetyPreference)
        val shortestDistanceMeters: Double = routeList.minOf { it.distanceMeters }
        return shortestDistanceMeters * (1 + detourBudgetRatio)
    }

    // Tmap 이 이 옵션으로 길을 주지 못하면(키 없음·호출 실패·쓸 수 없는 응답) null 이고, 부르는 쪽은 그 후보만 버린다.
    private fun fetch(query: RouteRequest, searchOption: String, waypoints: List<GeoPoint> = emptyList()): RouteCandidate? {
        val route: TmapRoute? =
            tmapClient.fetch(
                origin = query.origin.toTmapCoord(),
                destination = query.destination.toTmapCoord(),
                destinationName = query.destinationName.trim().ifEmpty { "목적지" },
                searchOption = searchOption,
                passList = waypoints.map { it.toTmapCoord() },
            )
        if (route == null) {
            return null
        }
        return route.toRouteCandidate()
    }

    private companion object {
        // Tmap searchOption 규격: 추천=0, 대로우선=4, 최단=10.
        val SEARCH_OPTIONS: List<String> = listOf("0", "4", "10")
        const val VIA_SEARCH_OPTION: String = "0"
        val DETOUR_DISTANCE_BUDGETS: Map<SafetyPreference, Double> =
            mapOf(
                SafetyPreference.BALANCED to 0.2,
                SafetyPreference.SAFE to 0.35,
                SafetyPreference.SAFEST to 0.6,
            )
    }
}

private fun TmapRoute.toRouteCandidate(): RouteCandidate {
    return RouteCandidate(
        searchOption = searchOption,
        path = path.toGeoPoints(),
        distanceMeters = distanceMeters,
        timeSeconds = timeSeconds,
        steps = steps.toNavigationSteps(),
    )
}

private fun List<NavStep>.toNavigationSteps(): List<NavigationStep> {
    val navigationSteps: ArrayList<NavigationStep> = ArrayList(size)
    for (step in this) {
        navigationSteps.add(
            NavigationStep(
                index = step.index,
                lat = step.lat,
                lng = step.lng,
                description = step.description,
                turnType = step.turnType,
                distanceMeters = step.distanceMeters,
                timeSeconds = step.timeSeconds,
                pointType = step.pointType,
            ),
        )
    }
    return navigationSteps
}

private fun List<TmapCoord>.toGeoPoints(): List<GeoPoint> {
    val points: ArrayList<GeoPoint> = ArrayList(size)
    for (coord in this) {
        points.add(GeoPoint(coord.lat, coord.lng))
    }
    return points
}

private fun GeoPoint.toTmapCoord(): TmapCoord {
    return TmapCoord(lat, lng)
}
