package io.soo.bueongi.core.route.api.controller

import io.soo.bueongi.core.route.api.request.RouteRequest
import io.soo.bueongi.core.route.api.response.RouteOptionResponse
import io.soo.bueongi.core.route.application.service.RouteOptionService
import io.soo.bueongi.core.route.domain.model.RouteOptionResult
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RestController

@RestController
class RouteOptionController(
    private val routeOptionService: RouteOptionService,
) {
    // @Valid 를 붙이지 않는다. 좌표 범위와 여정 거리는 RouteRequest 생성자가 검증하고, 그때의 실패 응답(code·문구)이 앱과의 계약이다.
    @PostMapping("/api/routes")
    fun find(@RequestBody request: RouteRequest): List<RouteOptionResponse> {
        val results: List<RouteOptionResult> = routeOptionService.find(request.toCommand())
        return RouteOptionResponse.from(results)
    }
}
