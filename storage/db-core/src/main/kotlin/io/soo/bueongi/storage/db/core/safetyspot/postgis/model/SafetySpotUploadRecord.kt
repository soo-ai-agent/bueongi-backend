package io.soo.bueongi.storage.db.core.safetyspot.postgis.model

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.Instant

// 한 종류의 마지막 업로드. rowCount 는 그때 파일에서 읽어 넘긴 줄 수다.
// 키에는 JPA 변환기가 걸리지 않아(JPA 규격) 종류를 와이어 값(code) 그대로 둔다.
@Entity
@Table(name = "safety_spot_upload")
data class SafetySpotUploadRecord(
    @Id
    @Column(name = "type")
    val typeCode: String,
    val rowCount: Int,
    val uploadedAt: Instant,
)
