package io.soo.bueongi.storage.db.core.safetyspot.postgis.model

import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

// 같은 지점인지 가리는 좌표 소수 5자리(약 1.1m). DB 의 lat_e5, lng_e5 생성 열과 같은 값이다.
data class SafetySpotCoordKey(
    val latE5: Int,
    val lngE5: Int,
) {
    companion object {
        // DB 는 round(lat * 100000)으로 만든다. PostgreSQL 의 실수 round 는 가운데 값을 짝수 쪽으로 보내므로(rint)
        // 같은 규칙인 Math.rint 를 쓴다. Math.round 를 쓰면 .5 에서 DB 와 달라져 같은 좌표를 못 거르고 넣다가 실패한다.
        fun of(point: SafetySpotPoint): SafetySpotCoordKey {
            val latE5: Int = Math.rint(point.lat * 100000).toInt()
            val lngE5: Int = Math.rint(point.lng * 100000).toInt()
            return SafetySpotCoordKey(latE5, lngE5)
        }
    }
}
