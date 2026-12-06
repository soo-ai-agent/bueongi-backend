package io.soo.bueongi.core.share.domain.service

import io.soo.bueongi.core.enums.ShareProgressStatus
import io.soo.bueongi.core.share.domain.error.ShareSessionNotFoundException
import io.soo.bueongi.core.share.domain.model.ActiveShare
import io.soo.bueongi.core.share.domain.model.ShareLocationResult
import io.soo.bueongi.core.share.domain.model.ShareRouteResult
import io.soo.bueongi.core.share.domain.model.ShareWatchResult
import io.soo.bueongi.core.share.domain.model.progressStatus
import io.soo.bueongi.core.share.domain.model.requireOwner
import io.soo.bueongi.storage.redis.core.share.model.ShareSession
import io.soo.bueongi.storage.redis.core.share.model.StoredLocation
import io.soo.bueongi.storage.redis.core.share.store.ShareSessionStore
import org.springframework.stereotype.Component
import java.time.Clock
import java.time.Duration
import java.time.Instant

@Component
class ShareFinder(
    private val store: ShareSessionStore,
    private val clock: Clock,
    private val shareUrlBuilder: ShareUrlBuilder,
) {
    fun getOwned(token: String, ownerSecret: String?): ShareSession {
        val session: ShareSession? = store.findByToken(token)
        if (session == null) {
            throw ShareSessionNotFoundException()
        }
        session.requireOwner(ownerSecret)
        return session
    }

    fun findLocation(token: String): ShareLocationResult {
        val session: ShareSession? = store.findByToken(token)
        if (session == null) {
            return ShareLocationResult.Expired
        }
        val status: ShareProgressStatus = session.progressStatus(clock.instant())
        val location: StoredLocation? = session.location
        if (location == null) {
            return ShareLocationResult.Waiting(status)
        }
        return ShareLocationResult.Reported(location, status)
    }

    fun findRoute(token: String): ShareRouteResult {
        val session: ShareSession? = store.findByToken(token)
        if (session == null) {
            return ShareRouteResult.Expired
        }
        return ShareRouteResult.Active(session.route)
    }

    // 끝난 공유는 예외 없이 Expired 로 돌려주고, 살아 있는 공유의 소유자가 아닐 때만 404 를 던진다.
    fun getWatch(token: String, ownerSecret: String?): ShareWatchResult {
        val session: ShareSession? = store.findByToken(token)
        if (session == null) {
            return ShareWatchResult.Expired
        }
        session.requireOwner(ownerSecret)
        val watching: Boolean = store.isWatched(token)
        return ShareWatchResult.Active(watching, session.location)
    }

    fun listActive(): List<ActiveShare> {
        val now: Instant = clock.instant()
        val shares: ArrayList<ActiveShare> = ArrayList()
        for (session in store.findActive()) {
            shares.add(toActiveShare(session, now))
        }
        shares.sortWith(ActiveShare.LATEST_LOCATION_FIRST)
        return shares
    }

    private fun toActiveShare(session: ShareSession, now: Instant): ActiveShare {
        val ttlSeconds: Long = Duration.between(now, session.expiresAt).seconds.coerceAtLeast(0)
        val shareUrl: String = shareUrlBuilder.build(session.token)
        val viewerActive: Boolean = store.isWatched(session.token)
        return ActiveShare(
            token = session.token,
            shareUrl = shareUrl,
            location = session.location,
            ttlSeconds = ttlSeconds,
            viewerActive = viewerActive,
        )
    }

    fun countActive(): Int {
        return store.countActive()
    }

    fun storeBackendLabel(): String {
        return store.backend
    }
}
