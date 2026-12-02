package io.soo.bueongi.core.appinfo.api.controller

import io.soo.bueongi.core.appinfo.api.response.HealthStatus
import io.soo.bueongi.core.appinfo.domain.service.HealthService
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController

@RestController
class HealthController(
    private val healthService: HealthService,
) {
    @GetMapping("/api/health")
    fun get(): HealthStatus {
        return healthService.get()
    }
}
