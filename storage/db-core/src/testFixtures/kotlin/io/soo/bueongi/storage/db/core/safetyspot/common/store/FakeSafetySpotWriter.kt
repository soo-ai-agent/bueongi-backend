package io.soo.bueongi.storage.db.core.safetyspot.common.store

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

// 받은 것을 그대로 기억해 두는 테스트 대역. API 로 받은 점은 모두 새 좌표로 친다.
class FakeSafetySpotWriter : SafetySpotWriter {
    var lastType: SafetySpotType? = null
    var lastPoints: List<SafetySpotPoint>? = null
    val appendedByScope: LinkedHashMap<String, ArrayList<SafetySpotPoint>> = LinkedHashMap()

    override fun replaceUpload(type: SafetySpotType, points: List<SafetySpotPoint>) {
        lastType = type
        lastPoints = points
    }

    override fun appendNew(type: SafetySpotType, scope: String, points: List<SafetySpotPoint>): Int {
        appendedByScope.getOrPut(scope) { ArrayList() }.addAll(points)
        return points.size
    }
}
