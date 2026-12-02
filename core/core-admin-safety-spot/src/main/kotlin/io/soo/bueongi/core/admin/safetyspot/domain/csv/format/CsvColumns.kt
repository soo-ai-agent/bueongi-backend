package io.soo.bueongi.core.admin.safetyspot.domain.csv.format

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCoordSystem
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.support.util.Epsg5174
import io.soo.bueongi.support.util.Epsg5179
import io.soo.bueongi.support.util.Wgs84Point
import io.soo.bueongi.support.util.isInKorea

// 한 CSV 에서 시설의 각 값이 몇 번째 칸에 있는지. 칸 번호(Index)가 null 이면 이 CSV 에 그 머리글이 없다.
// 읽기 함수는 머리글이 없거나, 칸이 비었거나, 값을 읽을 수 없으면 null 을 돌려준다.
class CsvColumns(
    // 위도·경도 칸이 없을 때 X·Y 칸을 읽는 좌표계다.
    private val xyCoordSystem: SafetySpotCoordSystem,
    private val latIndex: Int?,
    private val lngIndex: Int?,
    private val xIndex: Int?,
    private val yIndex: Int?,
    private val nameIndex: Int?,
    private val addressIndex: Int?,
    private val purposeIndex: Int?,
    private val cameraCountIndex: Int?,
    private val phoneIndex: Int?,
    private val regionCodeIndex: Int?,
) {
    // 이 CSV 의 좌표를 실제로 읽는 좌표계다. 위도·경도 칸이 있으면 종류와 상관없이 WGS84 다.
    val coordSystem: SafetySpotCoordSystem
        get() {
            if (hasLatLng()) {
                return SafetySpotCoordSystem.WGS84
            }
            return xyCoordSystem
        }

    // 좌표가 없거나 한국 범위 밖이면 null 이다. 위경도 칸을 읽든 X, Y 를 바꾸든 같은 범위로 거른다 —
    // 외부 API 로 받은 좌표도 이 범위로 거르므로, 들어오는 길과 상관없이 같은 기준이 된다.
    fun location(row: List<String>): GeoPoint? {
        val latLng: Wgs84Point? = readLatLng(row)
        if (latLng == null) {
            return null
        }
        if (!isInKorea(latLng.lat, latLng.lng)) {
            return null
        }
        return GeoPoint(latLng.lat, latLng.lng)
    }

    fun name(row: List<String>): String? {
        return textAt(row, nameIndex)
    }

    fun address(row: List<String>): String? {
        return textAt(row, addressIndex)
    }

    fun purpose(row: List<String>): String? {
        return textAt(row, purposeIndex)
    }

    fun phone(row: List<String>): String? {
        return textAt(row, phoneIndex)
    }

    fun regionCode(row: List<String>): String? {
        return textAt(row, regionCodeIndex)
    }

    // 원천이 빈칸 대신 0 을 넣는 일이 있어, 0 이하는 없음으로 본다.
    fun cameraCount(row: List<String>): Int? {
        val text: String? = textAt(row, cameraCountIndex)
        if (text == null) {
            return null
        }
        val count: Int? = text.toIntOrNull()
        if (count == null) {
            return null
        }
        if (count <= 0) {
            return null
        }
        return count
    }

    // 위도·경도 칸이 있으면 그대로, 없으면 X·Y 칸을 이 CSV 의 좌표계에서 위경도로 바꿔 읽는다.
    private fun readLatLng(row: List<String>): Wgs84Point? {
        if (hasLatLng()) {
            val lat: Double? = numberAt(row, latIndex)
            if (lat == null) {
                return null
            }
            val lng: Double? = numberAt(row, lngIndex)
            if (lng == null) {
                return null
            }
            return Wgs84Point(lat, lng)
        }
        val x: Double? = numberAt(row, xIndex)
        if (x == null) {
            return null
        }
        val y: Double? = numberAt(row, yIndex)
        if (y == null) {
            return null
        }
        return toLatLng(x, y)
    }

    private fun hasLatLng(): Boolean {
        return latIndex != null && lngIndex != null
    }

    // 위도·경도 칸이 있으면 readLatLng 가 이 함수를 부르지 않으므로, 여기서 WGS84 는 바꿀 X·Y 가 없다는 뜻이다.
    private fun toLatLng(x: Double, y: Double): Wgs84Point? {
        return when (xyCoordSystem) {
            SafetySpotCoordSystem.EPSG5179 -> Epsg5179.toWgs84(x, y)
            SafetySpotCoordSystem.EPSG5174 -> Epsg5174.toWgs84(x, y)
            SafetySpotCoordSystem.WGS84 -> null
        }
    }

    // 마지막 칸이 잘린 짧은 줄이 흔해, 칸 번호가 줄 길이를 넘으면 없음으로 본다.
    private fun textAt(row: List<String>, index: Int?): String? {
        if (index == null || index >= row.size) {
            return null
        }
        val trimmed: String = row[index].trim()
        if (trimmed.isEmpty()) {
            return null
        }
        return trimmed
    }

    private fun numberAt(row: List<String>, index: Int?): Double? {
        val text: String? = textAt(row, index)
        if (text == null) {
            return null
        }
        return text.toDoubleOrNull()
    }
}
