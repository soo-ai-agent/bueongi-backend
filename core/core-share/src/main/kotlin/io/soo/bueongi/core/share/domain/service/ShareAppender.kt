package io.soo.bueongi.core.share.domain.service

import io.soo.bueongi.core.share.domain.model.DEFAULT_EXPIRES_HOURS
import io.soo.bueongi.core.share.domain.model.MISSED_ARRIVAL_GRACE_SECONDS
import io.soo.bueongi.core.share.domain.model.ShareCreateResult
import io.soo.bueongi.storage.redis.core.share.model.ShareSession
import io.soo.bueongi.storage.redis.core.share.store.ShareSessionStore
import org.springframework.stereotype.Component
import java.security.SecureRandom
import java.time.Clock
import java.time.Instant
import java.util.Base64

@Component
class ShareAppender(
    private val store: ShareSessionStore,
    private val clock: Clock,
    private val shareUrlBuilder: ShareUrlBuilder,
) {
    private val random: SecureRandom = SecureRandom()
    private val tokenEncoder: Base64.Encoder = Base64.getUrlEncoder().withoutPadding()

    fun append(expiresInHours: Int?, etaSeconds: Int?): ShareCreateResult {
        val hours: Int = expiresInHours ?: DEFAULT_EXPIRES_HOURS
        val token: String = newToken()
        val ownerSecret: String = newToken()
        val now: Instant = clock.instant()
        val expiresAt: Instant = now.plusSeconds(hours.toLong() * SECONDS_PER_HOUR)
        var expectedArrivalAt: Instant? = null
        if (etaSeconds != null) {
            expectedArrivalAt = now.plusSeconds(etaSeconds.toLong() + MISSED_ARRIVAL_GRACE_SECONDS)
        }
        val session: ShareSession =
            ShareSession(
                token = token,
                ownerSecret = ownerSecret,
                createdAt = now,
                expiresAt = expiresAt,
                location = null,
                expectedArrivalAt = expectedArrivalAt,
            )
        store.save(session)
        val shareUrl: String = shareUrlBuilder.build(token)
        return ShareCreateResult(
            token = token,
            ownerSecret = ownerSecret,
            shareUrl = shareUrl,
            expiresAt = expiresAt,
        )
    }

    private fun newToken(): String {
        val bytes: ByteArray = ByteArray(TOKEN_BYTES)
        random.nextBytes(bytes)
        return tokenEncoder.encodeToString(bytes)
    }

    private companion object {
        const val TOKEN_BYTES: Int = 16
        const val SECONDS_PER_HOUR: Long = 3600L
    }
}
