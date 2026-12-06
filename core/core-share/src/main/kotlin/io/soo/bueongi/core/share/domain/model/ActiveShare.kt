package io.soo.bueongi.core.share.domain.model

import io.soo.bueongi.storage.redis.core.share.model.StoredLocation

data class ActiveShare(
    val token: String,
    val shareUrl: String,
    // 앱이 아직 위치를 올리지 않았으면 null 이 가능함
    val location: StoredLocation?,
    val ttlSeconds: Long,
    val viewerActive: Boolean,
) {
    fun updatedAtMs(): Long? {
        if (location == null) {
            return null
        }
        return location.updatedAt.toEpochMilli()
    }

    companion object {
        // 위치를 올린 공유가 먼저, 그 안에서는 최근에 올린 순, 나머지는 token 순이다.
        val LATEST_LOCATION_FIRST: Comparator<ActiveShare> =
            compareByDescending<ActiveShare> { it.updatedAtMs() != null }
                .thenByDescending { it.updatedAtMs() ?: 0L }
                .thenBy { it.token }
    }
}
