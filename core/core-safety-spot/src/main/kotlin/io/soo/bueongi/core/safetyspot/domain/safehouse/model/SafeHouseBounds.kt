package io.soo.bueongi.core.safetyspot.domain.safehouse.model

import io.soo.bueongi.client.safe182.MapBounds
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

internal fun List<SafetySpotPoint>.toBounds(): MapBounds {
    return MapBounds(
        minLat = minOf { it.lat },
        minLng = minOf { it.lng },
        maxLat = maxOf { it.lat },
        maxLng = maxOf { it.lng },
    )
}
