package io.soo.bueongi.core.admin.safetyspot.api.controller

import io.soo.bueongi.core.admin.safetyspot.api.response.RegionResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.RegionSpotsResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.StatusResponse
import io.soo.bueongi.core.admin.safetyspot.application.status.service.StatusRegionService
import io.soo.bueongi.core.admin.safetyspot.application.status.service.StatusService
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusRegionCount
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusRegionSpots
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusTypeSummary
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

@RestController
class StatusController(
    private val statusService: StatusService,
    private val statusRegionService: StatusRegionService,
) {
    @GetMapping("/api/admin/safety-spot-status")
    fun find(): StatusResponse {
        val summaries: List<StatusTypeSummary> = statusService.list()
        return StatusResponse.from(summaries)
    }

    @GetMapping("/api/admin/safety-spot-status/regions")
    fun findRegions(): List<RegionResponse> {
        val counts: List<StatusRegionCount> = statusRegionService.list()
        return RegionResponse.from(counts)
    }

    @GetMapping("/api/admin/safety-spot-status/regions/{code}/spots")
    fun findRegionSpots(
        @PathVariable code: String,
        @RequestParam(required = false, defaultValue = "2000") limit: Int,
    ): RegionSpotsResponse {
        val spots: StatusRegionSpots = statusRegionService.listSpots(code, limit)
        return RegionSpotsResponse.from(spots)
    }
}
