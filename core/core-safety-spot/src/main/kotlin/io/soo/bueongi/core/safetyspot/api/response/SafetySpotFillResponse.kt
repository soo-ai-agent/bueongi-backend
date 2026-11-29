package io.soo.bueongi.core.safetyspot.api.response

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill

data class SafetySpotFillResponse(
    val type: SafetySpotType,
    val scope: String,
    val calls: Int,
    val received: Int,
    val saved: Int,
    val duplicated: Int,
    val nextPage: Int,
    // 원천이 전체 건수를 알려 주지 않으면 null 이다.
    val totalPages: Int?,
    val completed: Boolean,
) {
    companion object {
        // calls·received·saved 는 이번 실행의 값이고, nextPage·totalPages·completed 는 실행 뒤의 진행 위치다.
        fun from(fill: SafetySpotFill, calls: Int, received: Int, saved: Int): SafetySpotFillResponse {
            return SafetySpotFillResponse(
                type = fill.type,
                scope = fill.scope,
                calls = calls,
                received = received,
                saved = saved,
                duplicated = received - saved,
                nextPage = fill.nextPage,
                totalPages = fill.totalPages,
                completed = fill.completed,
            )
        }
    }
}
