package io.soo.bueongi.core.route.application.service

import io.soo.bueongi.core.route.application.command.RouteFindCommand
import io.soo.bueongi.core.route.domain.model.RouteCandidate
import io.soo.bueongi.core.route.domain.model.RouteOptionResult
import io.soo.bueongi.core.route.domain.model.ScoredRoute
import io.soo.bueongi.core.route.domain.service.DetourRouteFinder
import io.soo.bueongi.core.route.domain.service.RouteCandidateMerger
import io.soo.bueongi.core.route.domain.service.RouteFinder
import io.soo.bueongi.core.route.domain.service.RouteOptionAssembler
import io.soo.bueongi.core.route.domain.service.RouteTypeAssigner
import org.springframework.stereotype.Service

@Service
class RouteOptionService(
    private val routeFinder: RouteFinder,
    private val detourRouteFinder: DetourRouteFinder,
    private val candidateMerger: RouteCandidateMerger,
    private val typeAssigner: RouteTypeAssigner,
    private val assembler: RouteOptionAssembler,
) {
    // 흐름 안에서 지도 공급자(외부 시스템)를 여러 번 부르므로 @Transactional 을 붙이지 않는다.
    fun find(command: RouteFindCommand): List<RouteOptionResult> {
        val baseRoutes: List<RouteCandidate> =
            routeFinder.list(command.origin, command.destination, command.destinationName)

        // 길을 잃어 다시 부른 것이면 빨리 답해야 해서 우회를 찾지 않는다.
        val routes: ArrayList<RouteCandidate> = ArrayList(baseRoutes)
        if (!command.reroute) {
            val detourRoutes: List<RouteCandidate> =
                detourRouteFinder.list(
                    origin = command.origin,
                    destination = command.destination,
                    destinationName = command.destinationName,
                    safetyPreference = command.safetyPreference,
                    baseRoutes = baseRoutes,
                )
            routes.addAll(detourRoutes)
        }

        val candidates: List<RouteCandidate> = candidateMerger.merge(routes)
        val scoredRoutes: List<ScoredRoute> = typeAssigner.assignOneRoutePerType(candidates)
        return assembler.assemble(scoredRoutes, command.origin, command.destination)
    }
}
