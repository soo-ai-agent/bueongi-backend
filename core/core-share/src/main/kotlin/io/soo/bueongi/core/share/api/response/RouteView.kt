package io.soo.bueongi.core.share.api.response

import io.soo.bueongi.core.share.domain.model.ShareRouteResult
import io.soo.bueongi.storage.redis.core.share.model.StoredRoute

data class RouteView(
    val expired: Boolean,
    val route: RouteContext?,
) {
    companion object {
        private val EXPIRED: RouteView = RouteView(expired = true, route = null)

        fun from(result: ShareRouteResult): RouteView =
            when (result) {
                is ShareRouteResult.Expired -> EXPIRED
                is ShareRouteResult.Active -> active(result.route)
            }

        // 공유는 살아 있지만 경로를 아직 올리지 않았으면 storedRoute 는 null.
        private fun active(storedRoute: StoredRoute?): RouteView {
            var route: RouteContext? = null
            if (storedRoute != null) {
                route = RouteContext.from(storedRoute)
            }
            return RouteView(expired = false, route = route)
        }
    }
}
