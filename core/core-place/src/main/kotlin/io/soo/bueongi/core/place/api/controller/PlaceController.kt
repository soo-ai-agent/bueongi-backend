package io.soo.bueongi.core.place.api.controller

import io.soo.bueongi.client.place.Place
import io.soo.bueongi.core.place.api.request.PlaceSearchRequest
import io.soo.bueongi.core.place.api.response.PlaceResponse
import io.soo.bueongi.core.place.application.service.PlaceSearchService
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController

@RestController
class PlaceController(
    private val placeSearchService: PlaceSearchService,
) {
    @GetMapping("/api/places/search")
    fun search(request: PlaceSearchRequest): List<PlaceResponse> {
        val places: List<Place> = placeSearchService.search(request.searchKeyword)
        return PlaceResponse.from(places)
    }
}
