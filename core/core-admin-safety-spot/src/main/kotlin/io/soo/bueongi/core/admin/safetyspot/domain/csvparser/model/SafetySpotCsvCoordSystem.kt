package io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model

import com.fasterxml.jackson.annotation.JsonValue

enum class SafetySpotCsvCoordSystem(
    @get:JsonValue val wireName: String,
) {
    WGS84("wgs84"),
    EPSG5179("epsg5179"),
    EPSG5174("epsg5174"),
}
