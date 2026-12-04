package io.soo.bueongi.core.admin.safetyspot.domain.status.service

import io.soo.bueongi.core.admin.safetyspot.api.response.RegionResponse
import io.soo.bueongi.core.admin.safetyspot.api.response.RegionSpotsResponse
import io.soo.bueongi.core.admin.safetyspot.domain.error.InvalidSpotLimitException
import io.soo.bueongi.core.admin.safetyspot.domain.status.implement.StatusRegionNameCatalog
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusRegionName
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusRegionCount
import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusRegionSpots
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.RegionTypeCount
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotSource
import org.springframework.stereotype.Service

@Service
class StatusRegionService(
    private val safetySpotSource: SafetySpotSource,
    private val regionNames: StatusRegionNameCatalog,
) {
    fun list(): List<RegionResponse> {
        val typeCountsByCode: LinkedHashMap<String, ArrayList<RegionTypeCount>> = LinkedHashMap()
        for (typeCount in safetySpotSource.countByRegion()) {
            val code: String = shownCodeOf(typeCount.regionCode)
            typeCountsByCode.getOrPut(code) { ArrayList() }.add(typeCount)
        }

        val counts: ArrayList<StatusRegionCount> = ArrayList(typeCountsByCode.size)
        for ((code, typeCounts) in typeCountsByCode) {
            val region: StatusRegionName = regionNames.findByCode(code)
            counts.add(StatusRegionCount.from(code, region, typeCounts))
        }
        counts.sortByDescending { it.total }
        return RegionResponse.from(counts)
    }

    fun findByCode(code: String, limit: Int): RegionSpotsResponse {
        if (limit <= 0) {
            throw InvalidSpotLimitException(limit)
        }
        val maxCount: Int = minOf(limit, MAX_SPOTS)
        val pointsByType: Map<SafetySpotType, List<SafetySpotPoint>> = findPointsByType(code)
        val region: StatusRegionName = regionNames.findByCode(code)
        val found: StatusRegionSpots = StatusRegionSpots.from(code, region, pointsByType, maxCount)
        return RegionSpotsResponse.from(found)
    }

    private fun findPointsByType(code: String): Map<SafetySpotType, List<SafetySpotPoint>> {
        val storedCode: String = storedCodeOf(code)
        val pointsByType: LinkedHashMap<SafetySpotType, List<SafetySpotPoint>> = LinkedHashMap()
        for (type in SafetySpotType.entries) {
            val points: List<SafetySpotPoint> = safetySpotSource.findByRegion(type, storedCode)
            if (points.isNotEmpty()) {
                pointsByType[type] = points
            }
        }
        return pointsByType
    }

    private fun shownCodeOf(storedCode: String): String {
        val code: String = storedCode.trim()
        if (code == STORED_CODE_OF_UNKNOWN) {
            return StatusRegionCount.UNKNOWN_CODE
        }
        return code
    }

    private fun storedCodeOf(shownCode: String): String {
        if (shownCode == StatusRegionCount.UNKNOWN_CODE) {
            return STORED_CODE_OF_UNKNOWN
        }
        return shownCode
    }

    private companion object {
        const val MAX_SPOTS: Int = 5_000
        const val STORED_CODE_OF_UNKNOWN: String = ""
    }
}
