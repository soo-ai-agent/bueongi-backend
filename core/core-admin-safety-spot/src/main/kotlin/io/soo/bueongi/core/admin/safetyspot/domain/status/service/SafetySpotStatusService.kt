package io.soo.bueongi.core.admin.safetyspot.domain.status.service

import io.soo.bueongi.core.admin.safetyspot.domain.status.model.SafetySpotStatus
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotOriginCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotRefreshRecord
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotSource
import org.springframework.stereotype.Service

@Service
class SafetySpotStatusService(
    private val safetySpotSource: SafetySpotSource,
) {
    fun list(): List<SafetySpotStatus> {
        val statuses: ArrayList<SafetySpotStatus> = ArrayList()
        for (type in SafetySpotType.entries) {
            val record: SafetySpotRefreshRecord? = safetySpotSource.findLastUpload(type)
            val count: SafetySpotOriginCount = safetySpotSource.countByOrigin(type)
            val status =
                SafetySpotStatus(
                    type = type,
                    fileCount = count.fileCount,
                    apiCount = count.apiCount,
                    lastRefreshAtMs = record?.savedAtMs,
                    lastRefreshCount = record?.replacedCount,
                )
            statuses.add(status)
        }
        return statuses
    }
}
