package io.soo.bueongi.core.share.api.controller

import io.soo.bueongi.core.share.api.request.CreateShareRequest
import io.soo.bueongi.core.share.api.request.EndShareRequest
import io.soo.bueongi.core.share.api.request.SaveRouteRequest
import io.soo.bueongi.core.share.api.request.UpdateLocationRequest
import io.soo.bueongi.core.share.api.request.WatchRequest
import io.soo.bueongi.core.share.api.response.CreateShareResponse
import io.soo.bueongi.core.share.api.response.LocationView
import io.soo.bueongi.core.share.api.response.RouteView
import io.soo.bueongi.core.share.api.response.UpdateLocationResponse
import io.soo.bueongi.core.share.api.response.WatchResponse
import io.soo.bueongi.core.share.application.service.ShareService
import io.soo.bueongi.core.share.domain.model.ShareCreateResult
import io.soo.bueongi.core.share.domain.model.ShareLocationResult
import io.soo.bueongi.core.share.domain.model.ShareRouteResult
import io.soo.bueongi.core.share.domain.model.ShareUpdateResult
import io.soo.bueongi.core.share.domain.model.ShareWatchResult
import jakarta.validation.Valid
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RestController

@RestController
class ShareController(
    private val service: ShareService,
) {
    @PostMapping("/share/create")
    fun create(
        @Valid @RequestBody(required = false) request: CreateShareRequest?,
    ): CreateShareResponse {
        val result: ShareCreateResult = service.create(request?.expiresInHours, request?.etaSeconds)
        return CreateShareResponse.from(result)
    }

    @PostMapping("/share/{token}/location")
    fun updateLocation(
        @PathVariable token: String,
        @Valid @RequestBody request: UpdateLocationRequest,
    ): UpdateLocationResponse {
        val result: ShareUpdateResult = service.updateLocation(token, request.ownerSecret, request.toCommand())
        return UpdateLocationResponse.from(result)
    }

    @GetMapping("/share/{token}/location")
    fun getLocation(
        @PathVariable token: String,
    ): LocationView {
        val result: ShareLocationResult = service.getLocation(token)
        return LocationView.from(result)
    }

    @PostMapping("/share/{token}/route")
    fun saveRoute(
        @PathVariable token: String,
        @Valid @RequestBody request: SaveRouteRequest,
    ): UpdateLocationResponse {
        val result: ShareUpdateResult = service.saveRoute(token, request.ownerSecret, request.toStoredRoute())
        return UpdateLocationResponse.from(result)
    }

    @GetMapping("/share/{token}/route")
    fun getRoute(
        @PathVariable token: String,
    ): RouteView {
        val result: ShareRouteResult = service.getRoute(token)
        return RouteView.from(result)
    }

    @PostMapping("/share/{token}/end")
    fun end(
        @PathVariable token: String,
        @Valid @RequestBody request: EndShareRequest,
    ) {
        service.end(token, request.ownerSecret)
    }

    @PostMapping("/share/{token}/watching")
    fun watching(
        @PathVariable token: String,
        @Valid @RequestBody request: WatchRequest,
    ): WatchResponse {
        val result: ShareWatchResult = service.getWatchingStatus(token, request.ownerSecret)
        return WatchResponse.from(result)
    }
}
