package io.soo.bueongi.client.datagokr.securitylamp

import io.soo.bueongi.client.datagokr.DataGoKrPagedFetcher
import io.soo.bueongi.client.datagokr.DataGoKrPoint
import io.soo.bueongi.client.datagokr.query.DataGoKrFieldNames
import io.soo.bueongi.support.util.FetchedPage
import org.springframework.stereotype.Component

// 전국 보안등(표준데이터): https://www.data.go.kr/data/15149415/openapi.do
@Component
class SecurityLampClient(
    private val fetcher: DataGoKrPagedFetcher,
) {
    val isEnabled: Boolean
        get() = fetcher.isEnabled

    // municipalityCode 가 null 이면 전국을 쪽 번호 순서로 받는다.
    fun fetchPage(pageNo: Int, municipalityCode: String?): FetchedPage<DataGoKrPoint>? {
        return fetcher.fetchPage(ENDPOINT, FIELDS, pageNo, municipalityCode)
    }

    private companion object {
        const val ENDPOINT: String = "https://api.data.go.kr/openapi/tn_pubr_public_scrty_lmp_api"

        val FIELDS: DataGoKrFieldNames =
            DataGoKrFieldNames(
                lat = listOf("latitude", "위도"),
                lng = listOf("longitude", "경도"),
                name = listOf("lmpLcNm", "보안등위치명", "관리번호"),
                address = listOf("rdnmadr", "lnmadr", "소재지도로명주소", "소재지지번주소"),
                sigungu = listOf("insttCode", "sggCd", "시군구코드", "제공기관코드"),
                phone = listOf("phoneNumber", "관리기관전화번호"),
            )
    }
}
