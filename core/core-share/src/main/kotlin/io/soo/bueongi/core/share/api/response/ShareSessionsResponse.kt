package io.soo.bueongi.core.share.api.response

import io.soo.bueongi.core.share.domain.model.ActiveShare

data class ShareSessionsResponse(
    val sessions: List<ActiveShareView>,
) {
    companion object {
        fun from(shares: List<ActiveShare>): ShareSessionsResponse {
            return ShareSessionsResponse(sessions = ActiveShareView.from(shares))
        }
    }
}
