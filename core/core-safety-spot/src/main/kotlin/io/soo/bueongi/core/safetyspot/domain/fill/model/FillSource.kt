package io.soo.bueongi.core.safetyspot.domain.fill.model

import io.soo.bueongi.core.enums.SafetySpotType

// 외부 API 로 받을 수 있는 종류 하나. enabled 는 서버에 그 원천의 인증키가 있는지다.
data class FillSource(
    val type: SafetySpotType,
    val enabled: Boolean,
    val nationwideOnly: Boolean,
)
