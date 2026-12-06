package io.soo.bueongi.core.share.domain.model

import io.soo.bueongi.core.enums.ShareProgressStatus
import io.soo.bueongi.storage.redis.core.share.model.StoredLocation

sealed interface ShareLocationResult {
    // 공유가 없거나 끝났다.
    data object Expired : ShareLocationResult

    // 공유는 살아 있지만 앱이 아직 위치를 올리지 않았다.
    data class Waiting(
        val status: ShareProgressStatus,
    ) : ShareLocationResult

    data class Reported(
        val location: StoredLocation,
        val status: ShareProgressStatus,
    ) : ShareLocationResult
}
