package io.soo.bueongi.storage.db.core.safetyspot.postgis.model

import io.soo.bueongi.core.enums.SafetySpotType
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.IdClass
import jakarta.persistence.Table
import java.time.Instant

// 한 종류·한 범위의 외부 API 받기가 어디까지 갔는지. 쪽 번호는 1부터다. 종류와 범위가 합쳐 한 행의 키다.
@Entity
@Table(name = "safety_spot_fill")
@IdClass(SafetySpotFillId::class)
data class SafetySpotFill(
    // 키에는 JPA 변환기가 걸리지 않아(JPA 규격) 종류를 와이어 값(code) 그대로 둔다. 읽을 때는 type 을 쓴다.
    @Id
    @Column(name = "type")
    val typeCode: String,
    @Id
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
    val type: SafetySpotType
        get() = checkNotNull(SafetySpotType.ofCode(typeCode)) { "모르는 시설 종류: $typeCode" }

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
                typeCode = type.code,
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
