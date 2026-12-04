package io.soo.bueongi.core.admin.safetyspot.domain.status.model

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.support.util.pickEvenly

data class StatusRegionSpots(
    val code: String,
    val sido: String,
    val name: String,
    val total: Int,
    val spots: List<SafetySpotPoint>,
) {
    companion object {
        fun from(
            code: String,
            region: StatusRegionName,
            pointsByType: Map<SafetySpotType, List<SafetySpotPoint>>,
            maxCount: Int,
        ): StatusRegionSpots {
            val showCountByType: Map<SafetySpotType, Int> = shareByType(pointsByType, maxCount)
            val shownSpots: ArrayList<SafetySpotPoint> = ArrayList(maxCount)
            var total: Int = 0
            for ((type, points) in pointsByType) {
                val showCount: Int = showCountByType.getValue(type)
                shownSpots.addAll(points.pickEvenly(showCount))
                total += points.size
            }
            return StatusRegionSpots(code = code, sido = region.sido, name = region.name, total = total, spots = shownSpots)
        }

        // 수가 많은 종류가 자리를 다 차지하지 않게, 종류마다 돌아가며 하나씩 준다.
        private fun shareByType(pointsByType: Map<SafetySpotType, List<SafetySpotPoint>>, maxCount: Int): Map<SafetySpotType, Int> {
            val showCountByType: LinkedHashMap<SafetySpotType, Int> = LinkedHashMap()
            for (type in pointsByType.keys) {
                showCountByType[type] = 0
            }
            var leftCount: Int = maxCount
            var gaveInThisRound: Boolean = true
            while (leftCount > 0 && gaveInThisRound) {
                gaveInThisRound = false
                for ((type, points) in pointsByType) {
                    val showCount: Int = showCountByType.getValue(type)
                    if (leftCount > 0 && showCount < points.size) {
                        showCountByType[type] = showCount + 1
                        leftCount--
                        gaveInThisRound = true
                    }
                }
            }
            return showCountByType
        }
    }
}
