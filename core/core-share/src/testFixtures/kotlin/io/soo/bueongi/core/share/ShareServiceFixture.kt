package io.soo.bueongi.core.share

import io.soo.bueongi.core.share.application.service.ShareService
import io.soo.bueongi.core.share.domain.service.ShareAppender
import io.soo.bueongi.core.share.domain.service.ShareFinder
import io.soo.bueongi.core.share.domain.service.ShareRemover
import io.soo.bueongi.core.share.domain.service.ShareUpdater
import io.soo.bueongi.core.share.domain.service.ShareUrlBuilder
import io.soo.bueongi.storage.redis.core.share.store.ShareSessionStore
import java.time.Clock

// 스프링 없이 ShareService 를 실제 도메인 서비스들로 조립한다. 조립 순서를 아는 곳을 이 함수 하나로 둔다.
fun shareServiceOf(store: ShareSessionStore, clock: Clock, baseUrl: String): ShareService {
    val shareUrlBuilder: ShareUrlBuilder = ShareUrlBuilder(baseUrl)
    val shareFinder: ShareFinder = ShareFinder(store, clock, shareUrlBuilder)
    val shareAppender: ShareAppender = ShareAppender(store, clock, shareUrlBuilder)
    val shareUpdater: ShareUpdater = ShareUpdater(shareFinder, store, clock)
    val shareRemover: ShareRemover = ShareRemover(store)
    return ShareService(shareFinder, shareAppender, shareUpdater, shareRemover)
}
