package io.soo.bueongi.core.safetyspot.domain.fill.model

// 외부 API 한 쪽을 받아 저장한 결과. totalPages 는 원천이 전체 건수를 알려 주지 않으면 null 이다.
data class FillPage(
    val received: Int,
    val saved: Int,
    val totalPages: Int?,
    val last: Boolean,
)
