package io.soo.bueongi.core.admin.safetyspot.domain.csv.format

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCoordSystem
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.support.util.Epsg5174
import io.soo.bueongi.support.util.Epsg5179
import io.soo.bueongi.support.util.Wgs84Point
import io.soo.bueongi.support.util.csv.CsvTable
import io.soo.bueongi.support.util.isInKorea

// 위도, 경도 칸이 있는 CSV 는 그 값을 쓰고, 없는 CSV 는 X, Y 칸을 위경도로 바꿔 쓴다.
class CsvLocationReader(
    private val xyCoordSystem: SafetySpotCoordSystem,
    private val latHeaders: List<String>,
    private val lngHeaders: List<String>,
) {
    fun coordSystemOf(table: CsvTable): SafetySpotCoordSystem {
        if (hasLatLng(table)) {
            return SafetySpotCoordSystem.WGS84
        }
        return xyCoordSystem
    }

    // 좌표가 없거나 한국 범위 밖이면 null 이다. 외부 API 로 받은 좌표도 같은 범위로 거른다.
    fun read(table: CsvTable, row: List<String>): GeoPoint? {
        val latLng: Wgs84Point? = readLatLng(table, row)
        if (latLng == null) {
            return null
        }
        if (!isInKorea(latLng.lat, latLng.lng)) {
            return null
        }
        return GeoPoint(latLng.lat, latLng.lng)
    }

    private fun readLatLng(table: CsvTable, row: List<String>): Wgs84Point? {
        if (hasLatLng(table)) {
            val lat: Double? = numberAt(table, row, latHeaders)
            val lng: Double? = numberAt(table, row, lngHeaders)
            if (lat == null || lng == null) {
                return null
            }
            return Wgs84Point(lat, lng)
        }
        val x: Double? = numberAt(table, row, X_HEADERS)
        val y: Double? = numberAt(table, row, Y_HEADERS)
        if (x == null || y == null) {
            return null
        }
        return when (xyCoordSystem) {
            SafetySpotCoordSystem.EPSG5179 -> Epsg5179.toWgs84(x, y)
            SafetySpotCoordSystem.EPSG5174 -> Epsg5174.toWgs84(x, y)
            SafetySpotCoordSystem.WGS84 -> null
        }
    }

    private fun hasLatLng(table: CsvTable): Boolean {
        return table.hasColumn(latHeaders) && table.hasColumn(lngHeaders)
    }

    private fun numberAt(table: CsvTable, row: List<String>, headers: List<String>): Double? {
        val text: String? = table.text(row, headers)
        if (text == null) {
            return null
        }
        return text.toDoubleOrNull()
    }

    private companion object {
        val X_HEADERS: List<String> = listOf("X좌표")
        val Y_HEADERS: List<String> = listOf("Y좌표")
    }
}
