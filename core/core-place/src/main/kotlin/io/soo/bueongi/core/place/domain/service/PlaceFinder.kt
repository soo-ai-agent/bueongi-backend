package io.soo.bueongi.core.place.domain.service

import io.soo.bueongi.client.place.Place
import io.soo.bueongi.client.place.PlaceSearchClient
import io.soo.bueongi.core.place.domain.error.PlaceSearchUnavailableException
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Component

@Component
class PlaceFinder(
    private val placeSearchClient: PlaceSearchClient,
) {
    private val log: Logger = LoggerFactory.getLogger(javaClass)

    fun listByKeyword(keyword: String): List<Place> {
        try {
            return placeSearchClient.search(keyword)
        } catch (e: Exception) {
            // 장소 검색 계약(client-place 의 PlaceSearchClient)에는 자기 예외 타입이 없다. 공급자 구현이 무엇을 던질지
            // 여기서는 알 수 없어서 좁은 타입으로 잡지 못하고 Exception 으로 받는다. 무엇이 터졌든 검색을 쓸 수 없는
            // 것이므로 PlaceSearchUnavailableException 으로 바꾸고, 원인은 그 예외에 안고 간다.
            // 계약에 예외 타입이 생기면 그 타입만 잡도록 좁힌다.
            // 로그에는 예외 종류만 남긴다. 외부 호출 실패의 예외 메시지에는 검색어나 인증키가 실린 URL 이 섞여 올 수 있다.
            log.warn("외부 장소 검색 실패 — 503 으로 알림 | 원인={}", e.javaClass.simpleName)
            throw PlaceSearchUnavailableException(cause = e)
        }
    }
}
