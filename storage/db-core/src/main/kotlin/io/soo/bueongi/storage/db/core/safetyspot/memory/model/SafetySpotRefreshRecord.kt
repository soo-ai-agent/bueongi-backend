package io.soo.bueongi.storage.db.core.safetyspot.memory.model

data class SafetySpotRefreshRecord(
    val savedAtMs: Long,
    val replacedCount: Int,
)
