package io.soo.bueongi.core.route.api.response

// basedOn 은 자료 기준 연월(YYYY.MM)인데 지금은 알 수 없어 늘 빈 값이다.
// 앱이 빈 값이면 기준일 문구를 접으므로, 응답 모양을 지키려고 칸은 남겨 둔다.
data class DataSourceResponse(
    val kind: String,
    val basedOn: String = "",
    val origin: String,
) {
    companion object {
        val LIVE: DataSourceResponse = DataSourceResponse(kind = "live", origin = "공공데이터포털·서울 열린데이터광장")
    }
}
