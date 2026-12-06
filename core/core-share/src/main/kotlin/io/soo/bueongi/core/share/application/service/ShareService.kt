package io.soo.bueongi.core.share.application.service

import io.soo.bueongi.core.share.application.command.LocationUpdateCommand
import io.soo.bueongi.core.share.domain.model.ActiveShare
import io.soo.bueongi.core.share.domain.model.ShareCreateResult
import io.soo.bueongi.core.share.domain.model.ShareLocationResult
import io.soo.bueongi.core.share.domain.model.ShareRouteResult
import io.soo.bueongi.core.share.domain.model.ShareUpdateResult
import io.soo.bueongi.core.share.domain.model.ShareWatchResult
import io.soo.bueongi.core.share.domain.service.ShareAppender
import io.soo.bueongi.core.share.domain.service.ShareFinder
import io.soo.bueongi.core.share.domain.service.ShareRemover
import io.soo.bueongi.core.share.domain.service.ShareUpdater
import io.soo.bueongi.storage.redis.core.share.model.StoredRoute
import org.springframework.stereotype.Service

@Service
class ShareService(
    private val shareFinder: ShareFinder,
    private val shareAppender: ShareAppender,
    private val shareUpdater: ShareUpdater,
    private val shareRemover: ShareRemover,
) {
    fun create(expiresInHours: Int?, etaSeconds: Int? = null): ShareCreateResult {
        return shareAppender.append(expiresInHours, etaSeconds)
    }

    fun listActive(): List<ActiveShare> {
        return shareFinder.listActive()
    }

    fun countActive(): Int {
        return shareFinder.countActive()
    }

    fun updateLocation(token: String, ownerSecret: String?, command: LocationUpdateCommand): ShareUpdateResult {
        return shareUpdater.updateLocation(
            token = token,
            ownerSecret = ownerSecret,
            lat = command.lat,
            lng = command.lng,
            remainingMeters = command.remainingMeters,
            remainingSeconds = command.remainingSeconds,
        )
    }

    fun saveRoute(token: String, ownerSecret: String?, route: StoredRoute): ShareUpdateResult {
        return shareUpdater.saveRoute(token, ownerSecret, route)
    }

    fun getRoute(token: String): ShareRouteResult {
        return shareFinder.findRoute(token)
    }

    fun getLocation(token: String): ShareLocationResult {
        val location: ShareLocationResult = shareFinder.findLocation(token)
        // 끝난 공유에는 보는 사람이 있다는 표시를 남기지 않는다.
        if (location is ShareLocationResult.Expired) {
            return location
        }
        shareUpdater.markWatched(token)
        return location
    }

    fun getLocationForAdmin(token: String): ShareLocationResult {
        return shareFinder.findLocation(token)
    }

    fun storeBackendLabel(): String {
        return shareFinder.storeBackendLabel()
    }

    fun end(token: String, ownerSecret: String?) {
        shareRemover.remove(token, ownerSecret)
    }

    fun getWatchingStatus(token: String, ownerSecret: String?): ShareWatchResult {
        return shareFinder.getWatch(token, ownerSecret)
    }
}
