package io.soo.bueongi.core.share.domain.model

import io.soo.bueongi.storage.redis.core.share.model.StoredLocation

sealed interface ShareWatchResult {
    // 공유가 없거나 끝났다.
    data object Expired : ShareWatchResult

    data class Active(
        val watching: Boolean,
        // 앱이 아직 위치를 올리지 않았으면 null 이 가능함
        val location: StoredLocation?,
    ) : ShareWatchResult
}
