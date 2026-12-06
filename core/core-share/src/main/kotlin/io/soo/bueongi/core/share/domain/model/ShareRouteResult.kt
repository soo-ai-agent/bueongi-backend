package io.soo.bueongi.core.share.domain.model

import io.soo.bueongi.storage.redis.core.share.model.StoredRoute

sealed interface ShareRouteResult {
    // 공유가 없거나 끝났다.
    data object Expired : ShareRouteResult

    data class Active(
        // 앱이 아직 경로를 올리지 않았으면 null 이 가능함
        val route: StoredRoute?,
    ) : ShareRouteResult
}
