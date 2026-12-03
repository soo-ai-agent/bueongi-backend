package io.soo.bueongi.core.auth.domain.service

import io.soo.bueongi.core.auth.domain.model.IpRange
import io.soo.bueongi.core.auth.domain.model.parseIpLiteral
import org.springframework.core.io.ClassPathResource
import org.springframework.stereotype.Component
import java.net.InetAddress

@Component
class KoreaAccessChecker {
    private val koreanRanges: List<IpRange> = loadKoreanRanges()

    fun allows(remoteAddress: String): Boolean {
        val address: InetAddress? = parseIpLiteral(remoteAddress)
        if (address == null) {
            return false
        }
        if (isInternal(address)) {
            return true
        }
        return isKorean(address)
    }

    fun countryCodeOf(remoteAddress: String): String {
        val address: InetAddress? = parseIpLiteral(remoteAddress)
        if (address == null || isInternal(address)) {
            return COUNTRY_UNKNOWN
        }
        if (isKorean(address)) {
            return KOREA
        }
        return OUTSIDE_KOREA
    }

    // 컨테이너 헬스체크, 같은 서버의 프록시, 개발 PC 처럼 인터넷을 거치지 않은 호출이다.
    private fun isInternal(address: InetAddress): Boolean {
        return address.isLoopbackAddress || address.isSiteLocalAddress || address.isLinkLocalAddress
    }

    // ponytail: 대역 1,141개를 처음부터 훑는다. 요청당 비교 1,141번이라 지금은 충분하다.
    // 대역이 크게 늘거나 요청 지연에 잡히면 정렬해 두고 이분 탐색으로 바꾼다.
    private fun isKorean(address: InetAddress): Boolean {
        for (range in koreanRanges) {
            if (range.contains(address)) {
                return true
            }
        }
        return false
    }

    private fun loadKoreanRanges(): List<IpRange> {
        val ranges: ArrayList<IpRange> = ArrayList()
        val lines: List<String> = ClassPathResource(RANGES_RESOURCE).inputStream.bufferedReader().use { it.readLines() }
        for (line in lines) {
            val cidr: String = line.trim()
            if (cidr.isEmpty() || cidr.startsWith("#")) {
                continue
            }
            ranges.add(IpRange.parse(cidr))
        }
        check(ranges.isNotEmpty()) { "한국 IP 대역 파일이 비어 있습니다: $RANGES_RESOURCE" }
        return ranges
    }

    private companion object {
        const val RANGES_RESOURCE: String = "korean-ip-ranges.txt"
        const val COUNTRY_UNKNOWN: String = ""
        const val KOREA: String = "KR"

        // 한국 대역만 갖고 있어 어느 나라인지는 모른다. ZZ 는 ISO 3166-1 이 "알 수 없는 나라"로 쓰라고 비워 둔 코드다.
        const val OUTSIDE_KOREA: String = "ZZ"
    }
}
