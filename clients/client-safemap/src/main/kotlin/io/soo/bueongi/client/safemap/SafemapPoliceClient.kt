package io.soo.bueongi.client.safemap

import io.soo.bueongi.client.safemap.response.SafemapPoliceRow
import io.soo.bueongi.client.safemap.response.SafemapResponse
import io.soo.bueongi.client.safemap.response.SafemapResponseHeader
import io.soo.bueongi.support.util.FetchedPage
import io.soo.bueongi.support.util.Wgs84Point
import io.soo.bueongi.support.util.resolveKoreanWgs84OrNull
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import org.springframework.web.client.RestClient
import java.net.URI

// 인증키는 URL-인코딩분 그대로 써야 해 URI 를 문자열로 조립한다.
@Component
class SafemapPoliceClient(
    @Value("\${bueongi.safemap.service-key:}") serviceKey: String,
    @Value("\${bueongi.safemap.base-url:https://safemap.go.kr}") baseUrl: String,
    restClientBuilder: RestClient.Builder,
) {
    private val log: Logger = LoggerFactory.getLogger(SafemapPoliceClient::class.java)
    private val serviceKey: String = serviceKey.trim()
    private val endpoint: String = "${baseUrl.trimEnd('/')}$PATH"
    private val restClient: RestClient = restClientBuilder.clone().build()

    val isEnabled: Boolean
        get() = serviceKey.isNotEmpty()

    // 한 번 부르면 외부 API 를 한 번만 부른다. null = 수집 실패, 빈 쪽과 다르다 — 호출자는 기존 데이터를 유지한다.
    fun fetchPage(pageNo: Int): FetchedPage<SafemapPolicePoint>? {
        check(isEnabled) { "생활안전지도 인증키 미설정 — isEnabled 확인 후 호출해야 한다." }
        val response: SafemapResponse? = requestPage(pageNo)
        if (response == null) {
            return null
        }
        if (!isSuccess(response.header)) {
            return null
        }
        val rows: List<SafemapPoliceRow> = response.body.items.item
        val points: List<SafemapPolicePoint> = toPoints(rows)
        return FetchedPage.of(points, pageNo, rows.size, PAGE_SIZE, response.body.totalCount)
    }

    private fun requestPage(pageNo: Int): SafemapResponse? {
        val url: String =
            "$endpoint?serviceKey=$serviceKey" +
                "&pageNo=$pageNo&numOfRows=$PAGE_SIZE&returnType=JSON"
        val response: SafemapResponse? =
            try {
                restClient.get().uri(URI.create(url)).retrieve().body(SafemapResponse::class.java)
            } catch (e: Exception) {
                log.warn(failureLine(cause = e.javaClass.simpleName, pageNo = pageNo))
                return null
            }
        if (response == null) {
            log.warn(failureLine(cause = "빈 응답(본문 없음)", pageNo = pageNo))
        }
        return response
    }

    private fun isSuccess(header: SafemapResponseHeader): Boolean {
        val code: String = header.resultCode
        if (code.isBlank() || code in SUCCESS_CODES) {
            return true
        }
        log.warn(
            failureLine(
                cause = "resultCode=$code",
                pageNo = 0,
            ),
        )
        return false
    }

    // 좌표를 0 으로 채워 보내는 행은 지도에 찍을 수 없어 버린다(실측).
    private fun toPoints(rows: List<SafemapPoliceRow>): List<SafemapPolicePoint> {
        val points: ArrayList<SafemapPolicePoint> = ArrayList()
        for (row in rows) {
            val point: Wgs84Point? = resolveKoreanWgs84OrNull(row.x, row.y)
            if (point == null) {
                continue
            }
            points.add(
                SafemapPolicePoint(
                    lat = point.lat,
                    lng = point.lng,
                    name = row.name.valueOrNull(),
                    address = row.roadAddress.valueOrNull(),
                    phone = row.phone.valueOrNull(),
                    regionCode = row.sigungu.valueOrNull(),
                ),
            )
        }
        return points
    }

    private fun failureLine(cause: String, pageNo: Int): String {
        val paging: String = if (pageNo > 0) "page=$pageNo" else ""
        return "$PROVIDER 수집 실패 | $PATH | $paging | 원인=$cause | 조치=수집 중단(기존 데이터 유지)"
    }

    private companion object {
        const val PATH: String = "/openapi2/IF_0036"

        // 송신 줄의 원천 이름과 같아야 세로로 짝이 보인다.
        const val PROVIDER: String = "safemap"

        const val PAGE_SIZE: Int = 1000

        val SUCCESS_CODES: Set<String> = setOf("0", "00")
    }
}

// 이 원천은 값이 없을 때 빈 칸이 아니라 `-` 를 적는다(실측).
private fun String?.valueOrNull(): String? {
    val text: String? = this?.trim()
    if (text == null) {
        return null
    }
    if (text.isEmpty() || text == "-" || text == "null") {
        return null
    }
    return text
}
