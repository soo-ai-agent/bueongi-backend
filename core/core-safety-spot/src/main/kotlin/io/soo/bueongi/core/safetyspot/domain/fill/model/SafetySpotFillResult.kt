package io.soo.bueongi.core.safetyspot.domain.fill.model

import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill

// calls·received·saved 는 이번 실행의 값이고, fill 은 실행 뒤의 진행 위치다.
data class SafetySpotFillResult(
    val fill: SafetySpotFill,
    val calls: Int,
    val received: Int,
    val saved: Int,
) {
    val duplicated: Int
        get() = received - saved
}
