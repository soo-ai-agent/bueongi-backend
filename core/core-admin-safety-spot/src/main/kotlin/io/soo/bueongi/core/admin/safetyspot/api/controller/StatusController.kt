package io.soo.bueongi.core.admin.safetyspot.api.controller

import io.soo.bueongi.core.admin.safetyspot.api.response.RegionResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.RegionSpotsResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.StatusResponse
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.RegionSafetySpotCount
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.RegionSafetySpots
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.SafetySpotStatus
import io.soo.bueongi.core.admin.safetyspot.domain.status.service.RegionStatusService
import io.soo.bueongi.core.admin.safetyspot.domain.status.service.StatusService
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

@RestController
class StatusController(
    private val statusService: StatusService,
    private val regionStatusService: RegionStatusService,
) {
    @GetMapping("/api/admin/safety-spot-status")
    fun find(): StatusResponse {
        val statuses: List<SafetySpotStatus> = statusService.list()
        return StatusResponse.from(statuses)
    }

    @GetMapping("/api/admin/safety-spot-status/regions")
    fun findRegions(): List<RegionResponse> {
        val counts: List<RegionSafetySpotCount> = regionStatusService.list()
        return RegionResponse.from(counts)
    }

    @GetMapping("/api/admin/safety-spot-status/regions/{code}/spots")
    fun findRegionSpots(
        @PathVariable code: String,
        @RequestParam(required = false, defaultValue = "2000") limit: Int,
    ): RegionSpotsResponse {
        val found: RegionSafetySpots = regionStatusService.findByCode(code, limit)
        return RegionSpotsResponse.from(found)
    }
}
