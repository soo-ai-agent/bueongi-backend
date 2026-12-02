package io.soo.bueongi.core.appinfo.api.controller

import io.soo.bueongi.core.appinfo.api.response.AppInfoResponse
import io.soo.bueongi.core.appinfo.domain.service.AppInfoService
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController

@RestController
class AppInfoController(
    private val appInfoService: AppInfoService,
) {
    @GetMapping("/api/app-info")
    fun get(): AppInfoResponse {
        return appInfoService.get()
    }
}
