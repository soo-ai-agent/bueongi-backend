package io.soo.bueongi.core.admin.safetyspot.api.controller

import io.soo.bueongi.core.admin.safetyspot.api.response.RegionSafetySpotResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.RegionSafetySpotsResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.SafetySpotStatusResponse
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.RegionSafetySpotCount
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.RegionSafetySpots
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.SafetySpotStatus
import io.soo.bueongi.core.admin.safetyspot.domain.status.service.RegionSafetySpotStatusService
import io.soo.bueongi.core.admin.safetyspot.domain.status.service.SafetySpotStatusService
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

@RestController
class SafetySpotStatusController(
    private val safetySpotStatusService: SafetySpotStatusService,
    private val regionStatusService: RegionSafetySpotStatusService,
) {
    @GetMapping("/api/admin/safety-spot-status")
    fun find(): SafetySpotStatusResponse {
        val statuses: List<SafetySpotStatus> = safetySpotStatusService.list()
        return SafetySpotStatusResponse.from(statuses)
    }

    @GetMapping("/api/admin/safety-spot-status/regions")
    fun findRegions(): List<RegionSafetySpotResponse> {
        val counts: List<RegionSafetySpotCount> = regionStatusService.list()
        return RegionSafetySpotResponse.from(counts)
    }

    @GetMapping("/api/admin/safety-spot-status/regions/{code}/spots")
    fun findRegionSpots(
        @PathVariable code: String,
        @RequestParam(required = false, defaultValue = "2000") limit: Int,
    ): RegionSafetySpotsResponse {
        val found: RegionSafetySpots = regionStatusService.findByCode(code, limit)
        return RegionSafetySpotsResponse.from(found)
    }
}
