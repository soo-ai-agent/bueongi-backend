package io.soo.bueongi.core.admin.safetyspot.domain.status.model

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.RegionTypeCount

data class RegionSafetySpotCount(
    val code: String,
    val sido: String,
    val name: String,
    val countsByType: Map<SafetySpotType, Int>,
    val fileCount: Int,
    val apiCount: Int,
    val center: GeoPoint?,
) {
    val total: Int
        get() {
            return fileCount + apiCount
        }

    companion object {
        const val UNKNOWN_CODE: String = "unknown"

        fun from(code: String, region: RegionName, typeCounts: List<RegionTypeCount>): RegionSafetySpotCount {
            val countsByType: LinkedHashMap<SafetySpotType, Int> = LinkedHashMap()
            var fileCount: Int = 0
            var apiCount: Int = 0
            var latSum: Double = 0.0
            var lngSum: Double = 0.0
            var locatedCount: Int = 0
            for (typeCount in typeCounts) {
                val countSoFar: Int = countsByType[typeCount.type] ?: 0
                countsByType[typeCount.type] = countSoFar + typeCount.total
                apiCount += typeCount.apiCount
                fileCount += typeCount.total - typeCount.apiCount
                latSum += typeCount.latSum
                lngSum += typeCount.lngSum
                locatedCount += typeCount.locatedCount
            }

            var center: GeoPoint? = null
            if (code != UNKNOWN_CODE && locatedCount > 0) {
                center = GeoPoint(lat = latSum / locatedCount, lng = lngSum / locatedCount)
            }

            return RegionSafetySpotCount(
                code = code,
                sido = region.sido,
                name = region.name,
                countsByType = countsByType,
                fileCount = fileCount,
                apiCount = apiCount,
                center = center,
            )
        }
    }
}
