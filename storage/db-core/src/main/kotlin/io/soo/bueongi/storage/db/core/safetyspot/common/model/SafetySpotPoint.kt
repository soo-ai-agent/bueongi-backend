package io.soo.bueongi.storage.db.core.safetyspot.common.model

import io.soo.bueongi.core.enums.SafetySpotType
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.SequenceGenerator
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
    // 시설을 만드는 쪽(CSV 읽기, 외부 API 받기)은 출처를 정하지 않는다. 저장소가 넣을 때 copy 로 정한다.
    val origin: SafetySpotOrigin = SafetySpotOrigin.UPLOAD,
    // 외부 API 로 받은 범위('nationwide' 또는 자치단체 코드). 업로드한 시설은 null 이다.
    val apiScope: String? = null,
) {
    // 시퀀스에서 1,000개씩 받아 붙인다(V202611301400). 묶어 넣으려면 DB 가 넣을 때 붙이는 방식이면 안 된다.
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "safety_spot_id")
    @SequenceGenerator(name = "safety_spot_id", sequenceName = "safety_spot_id_seq", allocationSize = 1000)
    val id: Long = 0

    // 좌표 소수 5자리. DB 가 lat, lng 에서 만드는 생성 열이라 읽기만 한다. 같은 지점을 가리는 기준이다.
    @Column(name = "lat_e5", insertable = false, updatable = false)
    val latE5: Int = 0

    @Column(name = "lng_e5", insertable = false, updatable = false)
    val lngE5: Int = 0

    fun toGeoPoint(): GeoPoint {
        return GeoPoint(lat, lng)
    }
}
