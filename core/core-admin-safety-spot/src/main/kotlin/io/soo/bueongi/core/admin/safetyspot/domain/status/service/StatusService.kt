package io.soo.bueongi.core.admin.safetyspot.domain.status.service

import io.soo.bueongi.core.admin.safetyspot.api.response.StatusResponse
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusTypeSummary
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotOriginCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotRefreshRecord
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotSource
import org.springframework.stereotype.Service

@Service
class StatusService(
    private val safetySpotSource: SafetySpotSource,
) {
    fun find(): StatusResponse {
        val statuses: ArrayList<StatusTypeSummary> = ArrayList()
        for (type in SafetySpotType.entries) {
            val count: SafetySpotOriginCount = safetySpotSource.countByOrigin(type)
            val lastUpload: SafetySpotRefreshRecord? = safetySpotSource.findLastUpload(type)
            statuses.add(StatusTypeSummary.from(type, count, lastUpload))
        }
        return StatusResponse.from(statuses)
    }
}
