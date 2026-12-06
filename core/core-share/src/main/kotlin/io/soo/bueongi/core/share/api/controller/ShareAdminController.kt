package io.soo.bueongi.core.share.api.controller

import io.soo.bueongi.core.share.api.response.LocationView
import io.soo.bueongi.core.share.api.response.RouteView
import io.soo.bueongi.core.share.api.response.ShareSessionsResponse
import io.soo.bueongi.core.share.api.response.ShareStatusResponse
import io.soo.bueongi.core.share.application.service.ShareService
import io.soo.bueongi.core.share.domain.model.ActiveShare
import io.soo.bueongi.core.share.domain.model.ShareLocationResult
import io.soo.bueongi.core.share.domain.model.ShareRouteResult
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RestController

@RestController
class ShareAdminController(
    private val shareService: ShareService,
) {
    @GetMapping("/api/admin/share-status")
    fun status(): ShareStatusResponse {
        val activeSessions: Int = shareService.countActive()
        return ShareStatusResponse.from(activeSessions)
    }

    @GetMapping("/api/admin/share-sessions")
    fun sessions(): ShareSessionsResponse {
        val shares: List<ActiveShare> = shareService.listActive()
        return ShareSessionsResponse.from(shares)
    }

    @GetMapping("/api/admin/share-sessions/{token}/location")
    fun sessionLocation(
        @PathVariable token: String,
    ): LocationView {
        val result: ShareLocationResult = shareService.getLocationForAdmin(token)
        return LocationView.from(result)
    }

    @GetMapping("/api/admin/share-sessions/{token}/route")
    fun sessionRoute(
        @PathVariable token: String,
    ): RouteView {
        val result: ShareRouteResult = shareService.getRoute(token)
        return RouteView.from(result)
    }
}
