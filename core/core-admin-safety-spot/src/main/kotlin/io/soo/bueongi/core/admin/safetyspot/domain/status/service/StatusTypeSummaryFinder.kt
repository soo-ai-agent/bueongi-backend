package io.soo.bueongi.core.admin.safetyspot.domain.status.service

import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusTypeSummary
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotOriginCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotRefreshRecord
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotSource
import org.springframework.stereotype.Component

@Component
class StatusTypeSummaryFinder(
    private val safetySpotSource: SafetySpotSource,
) {
    fun list(): List<StatusTypeSummary> {
        val summaries: ArrayList<StatusTypeSummary> = ArrayList()
        for (type in SafetySpotType.entries) {
            val count: SafetySpotOriginCount = safetySpotSource.countByOrigin(type)
            val lastUpload: SafetySpotRefreshRecord? = safetySpotSource.findLastUpload(type)
            summaries.add(StatusTypeSummary.from(type, count, lastUpload))
        }
        return summaries
    }
}
