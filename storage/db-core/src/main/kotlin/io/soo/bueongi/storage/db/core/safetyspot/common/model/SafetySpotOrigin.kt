package io.soo.bueongi.storage.db.core.safetyspot.common.model

// 시설이 어디서 왔는지. code 가 DB 의 origin 칸 값이다.
enum class SafetySpotOrigin(
    val code: String,
) {
    // 관리자가 올린 CSV
    UPLOAD("upload"),

    // 관리자가 실행한 외부 API 받기
    API("api"),
}
