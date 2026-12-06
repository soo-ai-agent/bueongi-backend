package io.soo.bueongi.core.admin.safetyspot.domain.status.service

import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusRegionCode
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusRegionCount
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusRegionName
import io.soo.bueongi.storage.db.core.safetyspot.common.model.RegionTypeCount
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotSource
import org.springframework.stereotype.Component

@Component
class StatusRegionCountFinder(
    private val safetySpotSource: SafetySpotSource,
    private val statusRegionNameFinder: StatusRegionNameFinder,
) {
    fun list(): List<StatusRegionCount> {
        val typeCountsByCode: LinkedHashMap<StatusRegionCode, ArrayList<RegionTypeCount>> = LinkedHashMap()
        for (typeCount in safetySpotSource.countByRegion()) {
            val code: StatusRegionCode = StatusRegionCode.ofStored(typeCount.regionCode)
            typeCountsByCode.getOrPut(code) { ArrayList() }.add(typeCount)
        }

        val counts: ArrayList<StatusRegionCount> = ArrayList(typeCountsByCode.size)
        for ((code, typeCounts) in typeCountsByCode) {
            val region: StatusRegionName = statusRegionNameFinder.getByCode(code.shown)
            counts.add(StatusRegionCount.from(code, region, typeCounts))
        }
        counts.sortByDescending { it.total }
        return counts
    }
}
