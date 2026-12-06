package io.soo.bueongi.core.safetyspot.api.controller

import io.soo.bueongi.core.safetyspot.api.request.NearbySafetySpotsRequest
import io.soo.bueongi.core.safetyspot.api.response.NearbySafetySpotsResponse
import io.soo.bueongi.core.safetyspot.application.nearby.service.NearbySafetySpotService
import io.soo.bueongi.core.safetyspot.domain.nearby.model.NearbySafetySpotResult
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController

@RestController
class SafetySpotController(
    private val nearbySafetySpotService: NearbySafetySpotService,
) {
    @GetMapping("/api/safety-spots/nearby")
    fun findNearby(request: NearbySafetySpotsRequest): NearbySafetySpotsResponse {
        val results: List<NearbySafetySpotResult> = nearbySafetySpotService.list(request.center)
        return NearbySafetySpotsResponse.from(results)
    }
}
