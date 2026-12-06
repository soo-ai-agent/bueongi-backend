package io.soo.bueongi.core.route.domain.service

import io.soo.bueongi.client.tmap.NavStep
import io.soo.bueongi.client.tmap.TmapCoord
import io.soo.bueongi.client.tmap.TmapRoute
import io.soo.bueongi.client.tmap.TmapRouteClient
import io.soo.bueongi.core.route.domain.error.RouteSearchUnavailableException
import io.soo.bueongi.core.route.domain.model.NavigationStep
import io.soo.bueongi.core.route.domain.model.RouteCandidate
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import org.springframework.stereotype.Component

// 지도 공급자를 바꾸면 clients 모듈과 이 파일만 바뀐다.
@Component
class RouteFinder(
    private val tmapClient: TmapRouteClient,
) {
    fun list(origin: GeoPoint, destination: GeoPoint, destinationName: String): List<RouteCandidate> {
        val routes: ArrayList<RouteCandidate> = ArrayList()
        for (searchOption in SEARCH_OPTIONS) {
            val route: RouteCandidate? = fetch(origin, destination, destinationName, searchOption)
            if (route != null) {
                routes.add(route)
            }
        }
        // 어느 옵션으로도 길을 받지 못했으면 경로를 지어내지 않고 사용 불가를 알린다.
        if (routes.isEmpty()) {
            throw RouteSearchUnavailableException()
        }
        return routes
    }

    fun findVia(
        origin: GeoPoint,
        destination: GeoPoint,
        destinationName: String,
        waypoints: List<GeoPoint>,
    ): RouteCandidate? {
        return fetch(origin, destination, destinationName, VIA_SEARCH_OPTION, waypoints)
    }

    // Tmap 이 이 옵션으로 길을 주지 못하면(키 없음·호출 실패·쓸 수 없는 응답) null 이고, 부르는 쪽은 그 후보만 버린다.
    private fun fetch(
        origin: GeoPoint,
        destination: GeoPoint,
        destinationName: String,
        searchOption: String,
        waypoints: List<GeoPoint> = emptyList(),
    ): RouteCandidate? {
        val route: TmapRoute? =
            tmapClient.fetch(
                origin = origin.toTmapCoord(),
                destination = destination.toTmapCoord(),
                destinationName = destinationName.trim().ifEmpty { "목적지" },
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
