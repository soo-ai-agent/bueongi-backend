package io.soo.bueongi.storage.db.core.safetyspot.file.model

import com.fasterxml.jackson.annotation.JsonIgnoreProperties
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint

@JsonIgnoreProperties(ignoreUnknown = true)
data class StoredSafetySpotCoord(
    val lat: Double? = null,
    val lng: Double? = null,
) {
    fun toGeoPoint(): GeoPoint? {
        return GeoPoint.orNull(lat, lng)
    }
}
