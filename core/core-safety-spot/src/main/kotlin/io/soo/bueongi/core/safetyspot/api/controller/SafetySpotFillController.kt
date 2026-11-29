package io.soo.bueongi.core.safetyspot.api.controller

import io.soo.bueongi.core.common.error.UnknownSafetySpotTypeException
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.api.response.SafetySpotFillResponse
import io.soo.bueongi.core.safetyspot.api.response.SafetySpotFillStatusResponse
import io.soo.bueongi.core.safetyspot.domain.fill.service.NATIONWIDE
import io.soo.bueongi.core.safetyspot.domain.fill.service.SafetySpotFillService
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
        return fillService.list()
    }

    @PostMapping("/api/admin/safety-spots/{type}/fill")
    fun fill(
        @PathVariable type: String,
        @RequestParam(defaultValue = NATIONWIDE) scope: String,
        @RequestParam(defaultValue = "1") maxCalls: Int,
        @RequestParam(defaultValue = "false") restart: Boolean,
    ): SafetySpotFillResponse {
        val safetySpotType: SafetySpotType = SafetySpotType.ofCdnType(type) ?: throw UnknownSafetySpotTypeException(type)
        return fillService.fill(safetySpotType, scope, maxCalls, restart)
    }
}
