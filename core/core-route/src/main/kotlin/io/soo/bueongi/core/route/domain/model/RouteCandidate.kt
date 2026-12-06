package io.soo.bueongi.core.route.domain.model

import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import kotlin.math.max
import kotlin.math.roundToInt
import kotlin.math.roundToLong

data class RouteCandidate(
    val searchOption: String,
    val path: List<GeoPoint>,
    val distanceMeters: Double,
    val timeSeconds: Int,
    val steps: List<NavigationStep>,
    // 기본(MAIN) 유형은 우회 후보를 집지 않아서, 안심시설 경유지를 강제한 우회 후보인지 표시해 둔다.
    val isDetour: Boolean = false,
) {
    // 좌표수가 PATH_SIZE_SLOT 미만이라는 전제다 — 넘으면 키가 충돌한다.
    val identityKey: Long
        get() = (distanceMeters.roundToLong() * PATH_SIZE_SLOT) + path.size

    // 1분이 안 걸리는 길도 0분이 아니라 1분으로 친다.
    val timeMinutes: Int
        get() = max(1, (timeSeconds / 60.0).roundToInt())

    companion object {
        const val PATH_SIZE_SLOT: Long = 1_000L
    }
}
