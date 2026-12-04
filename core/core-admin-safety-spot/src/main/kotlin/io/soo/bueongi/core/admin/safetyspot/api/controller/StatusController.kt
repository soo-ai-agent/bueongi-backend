package io.soo.bueongi.core.admin.safetyspot.api.controller

import io.soo.bueongi.core.admin.safetyspot.api.response.RegionResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.RegionSpotsResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.StatusResponse
import io.soo.bueongi.core.admin.safetyspot.domain.status.service.StatusRegionService
import io.soo.bueongi.core.admin.safetyspot.domain.status.service.StatusService
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

@RestController
class StatusController(
    private val statusService: StatusService,
    private val regionStatusService: StatusRegionService,
) {
    @GetMapping("/api/admin/safety-spot-status")
    fun find(): StatusResponse {
        return statusService.find()
    }

    @GetMapping("/api/admin/safety-spot-status/regions")
    fun findRegions(): List<RegionResponse> {
        return regionStatusService.list()
    }

    @GetMapping("/api/admin/safety-spot-status/regions/{code}/spots")
    fun findRegionSpots(
        @PathVariable code: String,
        @RequestParam(required = false, defaultValue = "2000") limit: Int,
    ): RegionSpotsResponse {
        return regionStatusService.findByCode(code, limit)
    }
}
