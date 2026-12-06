package io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model

enum class SafetySpotCsvCoordSystem(
    val wireName: String,
) {
    WGS84("wgs84"),
    EPSG5179("epsg5179"),
    EPSG5174("epsg5174"),
}
