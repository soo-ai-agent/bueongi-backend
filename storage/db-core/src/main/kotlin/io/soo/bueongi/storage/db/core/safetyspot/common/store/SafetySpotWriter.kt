package io.soo.bueongi.storage.db.core.safetyspot.common.store

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

// 실행 중 안심시설 쓰기 창구.
interface SafetySpotWriter {
    // 관리자 업로드. 그 종류의 파일 출처 행을 대신하고, 업로드에 든 지역의 API 조각을 지운다.
    // 남아 있는 API 행과 좌표(소수 5자리)가 같은 줄, 파일 안에서 좌표가 겹치는 줄은 넣지 않는다.
    fun replaceUpload(type: SafetySpotType, points: List<SafetySpotPoint>)

    // 외부 API 로 받은 시설. 같은 종류에 같은 좌표(소수 5자리)가 이미 있으면 넣지 않고, 전에 받은 것은 지우지 않는다.
    // 돌려주는 값은 새로 넣은 수다.
    fun appendNew(type: SafetySpotType, scope: String, points: List<SafetySpotPoint>): Int
}
