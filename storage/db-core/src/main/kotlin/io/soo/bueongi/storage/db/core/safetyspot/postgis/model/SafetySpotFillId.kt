package io.soo.bueongi.storage.db.core.safetyspot.postgis.model

import java.io.Serializable

// SafetySpotFill 의 키(종류 code, 범위). 기본값은 JPA 가 빈 키를 만들 때만 쓰인다.
data class SafetySpotFillId(
    val typeCode: String = "",
    val scope: String = "",
) : Serializable
