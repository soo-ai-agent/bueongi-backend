package io.soo.bueongi.core.admin.safetyspot.application.status.service

import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusRegionCount
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusRegionSpots
import io.soo.bueongi.core.admin.safetyspot.domain.status.service.StatusRegionCountFinder
import io.soo.bueongi.core.admin.safetyspot.domain.status.service.StatusRegionSpotFinder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
class StatusRegionService(
    private val statusRegionCountFinder: StatusRegionCountFinder,
    private val statusRegionSpotFinder: StatusRegionSpotFinder,
) {
    @Transactional(readOnly = true)
    fun list(): List<StatusRegionCount> {
        return statusRegionCountFinder.list()
    }

    @Transactional(readOnly = true)
    fun listSpots(code: String, limit: Int): StatusRegionSpots {
        return statusRegionSpotFinder.getByCode(code, limit)
    }
}
