package io.soo.bueongi.core.place.application.service

import io.soo.bueongi.client.place.Place
import io.soo.bueongi.core.place.domain.service.PlaceFinder
import org.springframework.stereotype.Service

@Service
class PlaceSearchService(
    private val placeFinder: PlaceFinder,
) {
    fun search(keyword: String): List<Place> {
        return placeFinder.listByKeyword(keyword)
    }
}
