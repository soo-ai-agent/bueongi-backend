package io.soo.bueongi.core.share.domain.model

import java.time.Instant

data class ShareUpdateResult(
    val updatedAt: Instant,
    val expiresAt: Instant,
)
