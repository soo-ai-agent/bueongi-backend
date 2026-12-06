package io.soo.bueongi.core.route.domain.model

import io.soo.bueongi.core.enums.RouteType
import io.soo.bueongi.core.route.domain.marker.model.SafetySpotPoi
import io.soo.bueongi.core.route.domain.safety.model.SafetyScore

data class RouteOptionResult(
    val id: String,
    val name: String,
    val type: RouteType,
    val tags: List<RouteTag>,
    val candidate: RouteCandidate,
    val score: SafetyScore,
    val markers: List<SafetySpotPoi>,
)
