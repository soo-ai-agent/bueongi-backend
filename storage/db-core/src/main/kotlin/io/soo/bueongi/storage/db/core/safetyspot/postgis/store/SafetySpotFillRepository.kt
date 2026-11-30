package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFillId
import org.springframework.data.jpa.repository.JpaRepository

// 종류는 와이어 값(SafetySpotType.code)으로 받는다. 키에는 JPA 변환기가 걸리지 않는다.
interface SafetySpotFillRepository : JpaRepository<SafetySpotFill, SafetySpotFillId> {
    // 그 종류, 그 범위를 받은 적이 없으면 null 이다.
    fun findByTypeCodeAndScope(typeCode: String, scope: String): SafetySpotFill?

    fun findByTypeCodeOrderByUpdatedAtDesc(typeCode: String): List<SafetySpotFill>
}
