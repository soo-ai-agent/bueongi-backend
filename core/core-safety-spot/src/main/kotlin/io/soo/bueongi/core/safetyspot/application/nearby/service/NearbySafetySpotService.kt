package io.soo.bueongi.core.safetyspot.application.nearby.service

import io.soo.bueongi.core.safetyspot.domain.nearby.model.NearbySafetySpotResult
import io.soo.bueongi.core.safetyspot.domain.nearby.service.NearbySafetySpotFinder
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
class NearbySafetySpotService(
    private val nearbySafetySpotFinder: NearbySafetySpotFinder,
) {
    @Transactional(readOnly = true)
    fun list(center: GeoPoint): List<NearbySafetySpotResult> {
        return nearbySafetySpotFinder.listNear(center)
    }
}
