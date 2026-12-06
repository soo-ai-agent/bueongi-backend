package io.soo.bueongi.core.safetyspot.api.controller

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.api.response.SafetySpotFillResponse
import io.soo.bueongi.core.safetyspot.api.response.SafetySpotFillStatusResponse
import io.soo.bueongi.core.safetyspot.application.fill.service.SafetySpotFillService
import io.soo.bueongi.core.safetyspot.domain.fill.model.NATIONWIDE
import io.soo.bueongi.core.safetyspot.domain.fill.model.SafetySpotFillResult
import io.soo.bueongi.core.safetyspot.domain.fill.model.SafetySpotFillStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

@RestController
class SafetySpotFillController(
    private val fillService: SafetySpotFillService,
) {
    @GetMapping("/api/admin/safety-spot-fills")
    fun list(): List<SafetySpotFillStatusResponse> {
        val statuses: List<SafetySpotFillStatus> = fillService.list()
        return SafetySpotFillStatusResponse.from(statuses)
    }

    @PostMapping("/api/admin/safety-spots/{type}/fill")
    fun fill(
        @PathVariable type: SafetySpotType,
        @RequestParam(defaultValue = NATIONWIDE) scope: String,
        @RequestParam(defaultValue = "1") maxCalls: Int,
        @RequestParam(defaultValue = "false") restart: Boolean,
    ): SafetySpotFillResponse {
        val result: SafetySpotFillResult = fillService.fill(type, scope, maxCalls, restart)
        return SafetySpotFillResponse.from(result)
    }
}
