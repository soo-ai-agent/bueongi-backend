package io.soo.bueongi.storage.db.core.safetyspot.common.model

import io.soo.bueongi.core.enums.SafetySpotType
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table

// 좌표 외의 칸은 원천(공공 API·CSV)마다 주는 것이 달라 비어 있을 수 있다.
// 전화는 보안등·지킴이집·치안시설만, 설치 목적과 카메라 수는 CCTV 만 원천이 준다.
// 지역 코드는 원천의 체계 그대로다 — 가로등·치안시설의 API 받기는 행정표준 시군구코드(5자리, 예: 종로구 11110),
// 나머지는 개방자치단체코드(7자리, 예: 종로구 3000000).
@Entity
@Table(name = "safety_spot")
data class SafetySpotPoint(
    val type: SafetySpotType,
    val lat: Double,
    val lng: Double,
    val name: String? = null,
    val regionCode: String? = null,
    val address: String? = null,
    val phone: String? = null,
    val purpose: String? = null,
    val cameraCount: Int? = null,
) {
    // DB 가 붙인다. 읽기에만 쓰는 엔티티라 코드가 값을 정하지 않는다 — 넣기는 PostgisSafetySpotStore 의 묶음 INSERT 가 한다.
    @Id
    val id: Long = 0

    fun toGeoPoint(): GeoPoint {
        return GeoPoint(lat, lng)
    }
}
