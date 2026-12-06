package io.soo.bueongi.core.share.domain.service

import io.soo.bueongi.core.share.domain.model.ShareUpdateResult
import io.soo.bueongi.storage.redis.core.share.model.ShareSession
import io.soo.bueongi.storage.redis.core.share.model.StoredLocation
import io.soo.bueongi.storage.redis.core.share.model.StoredRoute
import io.soo.bueongi.storage.redis.core.share.store.ShareSessionStore
import org.springframework.stereotype.Component
import java.time.Clock
import java.time.Instant

@Component
class ShareUpdater(
    private val shareFinder: ShareFinder,
    private val store: ShareSessionStore,
    private val clock: Clock,
) {
    fun updateLocation(
        token: String,
        ownerSecret: String?,
        lat: Double,
        lng: Double,
        remainingMeters: Double?,
        remainingSeconds: Double?,
    ): ShareUpdateResult {
        val session: ShareSession = shareFinder.getOwned(token, ownerSecret)
        val now: Instant = clock.instant()
        val location: StoredLocation =
            StoredLocation(
                lat = lat,
                lng = lng,
                updatedAt = now,
                remainingMeters = remainingMeters,
                remainingSeconds = remainingSeconds,
            )
        store.save(session.withLocation(location))
        return ShareUpdateResult(updatedAt = now, expiresAt = session.expiresAt)
    }

    fun saveRoute(token: String, ownerSecret: String?, route: StoredRoute): ShareUpdateResult {
        val session: ShareSession = shareFinder.getOwned(token, ownerSecret)
        val now: Instant = clock.instant()
        store.save(session.withRoute(route))
        return ShareUpdateResult(updatedAt = now, expiresAt = session.expiresAt)
    }

    fun markWatched(token: String) {
        store.markWatched(token)
    }
}
