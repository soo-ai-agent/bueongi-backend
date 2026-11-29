package io.soo.bueongi.storage.db.core.safetyspot.file.model

import com.fasterxml.jackson.annotation.JsonIgnoreProperties
import com.fasterxml.jackson.annotation.JsonSetter
import com.fasterxml.jackson.annotation.Nulls
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafePath

// 안심귀갓길 한 줄. 선이면 coords, 점 하나뿐이면 lat·lng 로 온다.
@JsonIgnoreProperties(ignoreUnknown = true)
data class StoredSafetySpotItem(
    val lat: Double? = null,
    val lng: Double? = null,
    @field:JsonSetter(nulls = Nulls.AS_EMPTY)
    val coords: List<StoredSafetySpotCoord> = emptyList(),
) {
    fun toSafePath(): SafePath? {
        val coordList: ArrayList<GeoPoint> = ArrayList()
        for (coord in coords) {
            val coordPoint: GeoPoint = coord.toGeoPoint() ?: continue
            coordList.add(coordPoint)
        }
        if (coordList.isNotEmpty()) {
            return SafePath(coords = coordList)
        }
        val point: GeoPoint = GeoPoint.orNull(lat, lng) ?: return null
        return SafePath(coords = listOf(point))
    }
}
