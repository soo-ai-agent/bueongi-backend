package io.soo.bueongi.core.safetyspot.domain.fill.service

import io.soo.bueongi.core.safetyspot.domain.fill.model.FillPage
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill
import io.soo.bueongi.storage.db.core.safetyspot.postgis.store.SafetySpotFillRepository
import org.springframework.stereotype.Component
import java.time.Clock

@Component
class SafetySpotFillUpdater(
    private val fills: SafetySpotFillRepository,
    private val clock: Clock,
) {
    fun recordPage(fill: SafetySpotFill, page: FillPage): SafetySpotFill {
        val nextFill: SafetySpotFill = fill.afterPage(page.received, page.saved, page.totalPages, page.last, clock.instant())
        fills.save(nextFill)
        return nextFill
    }
}
