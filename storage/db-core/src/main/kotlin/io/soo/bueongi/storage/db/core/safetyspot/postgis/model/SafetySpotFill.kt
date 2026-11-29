package io.soo.bueongi.storage.db.core.safetyspot.postgis.model

import io.soo.bueongi.core.enums.SafetySpotType
import java.time.Instant

// 한 종류·한 범위의 외부 API 받기가 어디까지 갔는지. 쪽 번호는 1부터다.
data class SafetySpotFill(
    val type: SafetySpotType,
    val scope: String,
    val nextPage: Int,
    // 원천이 전체 건수를 알려 주지 않으면 null 이다.
    val totalPages: Int?,
    val callCount: Int,
    val receivedCount: Int,
    val savedCount: Int,
    val completed: Boolean,
    val updatedAt: Instant,
) {
    fun afterPage(received: Int, saved: Int, totalPages: Int?, last: Boolean, now: Instant): SafetySpotFill {
        return copy(
            nextPage = nextPage + 1,
            totalPages = totalPages,
            callCount = callCount + 1,
            receivedCount = receivedCount + received,
            savedCount = savedCount + saved,
            completed = last,
            updatedAt = now,
        )
    }

    companion object {
        fun start(type: SafetySpotType, scope: String, now: Instant): SafetySpotFill {
            return SafetySpotFill(
                type = type,
                scope = scope,
                nextPage = 1,
                totalPages = null,
                callCount = 0,
                receivedCount = 0,
                savedCount = 0,
                completed = false,
                updatedAt = now,
            )
        }
    }
}
