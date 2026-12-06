package io.soo.bueongi.core.share.domain.service

import io.soo.bueongi.core.share.domain.model.requireOwner
import io.soo.bueongi.storage.redis.core.share.model.ShareSession
import io.soo.bueongi.storage.redis.core.share.store.ShareSessionStore
import org.springframework.stereotype.Component

@Component
class ShareRemover(
    private val store: ShareSessionStore,
) {
    fun remove(token: String, ownerSecret: String?) {
        val session: ShareSession? = store.findByToken(token)
        // 이미 끝난 공유를 또 끝내는 요청은 실패가 아니다.
        if (session == null) {
            return
        }
        session.requireOwner(ownerSecret)
        store.deleteByToken(token)
    }
}
