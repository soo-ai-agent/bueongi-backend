package io.soo.bueongi.core.safetyspot.domain.fill.model

import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill

data class SafetySpotFillStatus(
    val source: FillSource,
    val fills: List<SafetySpotFill>,
)
