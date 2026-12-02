package io.soo.bueongi.storage.redis.core.share.store

import io.soo.bueongi.storage.redis.core.share.model.ShareSession
import io.soo.bueongi.storage.redis.core.share.store.ShareSessionStore.Companion.WATCHED_FOR_SECONDS
import java.time.Clock
import java.time.Instant
import java.util.concurrent.ConcurrentHashMap

class InMemoryShareSessionStore(
    private val clock: Clock,
) : ShareSessionStore {
    private val sessions: ConcurrentHashMap<String, ShareSession> = ConcurrentHashMap<String, ShareSession>()
    private val viewers: ConcurrentHashMap<String, Instant> = ConcurrentHashMap<String, Instant>()

    override val backend: String = "memory"

    override fun save(session: ShareSession) {
        sessions[session.token] = session
    }

    override fun findByToken(token: String): ShareSession? {
        val session: ShareSession? = sessions[token]
        if (session == null) {
            return null
        }
        if (session.isExpired(clock.instant())) {
            // remove(key, value) 로 만료 판정 사이에 들어온 더 새 세션은 지우지 않는다(동시성 안전).
            sessions.remove(token, session)
            return null
        }
        return session
    }

    override fun deleteByToken(token: String) {
        sessions.remove(token)
        viewers.remove(token)
    }

    override fun markWatched(token: String) {
        viewers[token] = clock.instant()
    }

    override fun isWatched(token: String): Boolean {
        val last: Instant? = viewers[token]
        if (last == null) {
            return false
        }
        if (clock.instant().isBefore(last.plusSeconds(WATCHED_FOR_SECONDS))) {
            return true
        }
        viewers.remove(token, last)
        return false
    }

    override fun countActive(): Int {
        return findActive().size
    }

    override fun findActive(): List<ShareSession> {
        val now: Instant = clock.instant()
        val active: ArrayList<ShareSession> = ArrayList()
        for (session in sessions.values) {
            if (!session.isExpired(now)) {
                active.add(session)
            }
        }
        return active
    }
}
