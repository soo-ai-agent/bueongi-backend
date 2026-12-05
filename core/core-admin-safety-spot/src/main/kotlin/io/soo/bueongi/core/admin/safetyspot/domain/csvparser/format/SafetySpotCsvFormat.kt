package io.soo.bueongi.core.admin.safetyspot.domain.csvparser.format

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvCoordSystem
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvSkipReason
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.support.util.csv.CsvTable

class SafetySpotCsvFormat(
    val type: SafetySpotType,
    xyCoordSystem: SafetySpotCsvCoordSystem = SafetySpotCsvCoordSystem.WGS84,
    latHeaders: List<String> = listOf("위도"),
    lngHeaders: List<String> = listOf("경도"),
    private val nameHeaders: List<String> = emptyList(),
    private val addressHeaders: List<String> = emptyList(),
    private val purposeHeaders: List<String> = emptyList(),
    private val cameraCountHeaders: List<String> = emptyList(),
    private val phoneHeaders: List<String> = emptyList(),
    private val securityPurposes: Set<String> = emptySet(),
) {
    private val locationReader: SafetySpotCsvLocationReader = SafetySpotCsvLocationReader(xyCoordSystem, latHeaders, lngHeaders)

    fun coordSystemOf(table: CsvTable): SafetySpotCsvCoordSystem {
        return locationReader.coordSystemOf(table)
    }

    fun readRow(table: CsvTable, row: List<String>): SafetySpotCsvRowResult {
        val location: GeoPoint? = locationReader.read(table, row)
        if (location == null) {
            return SafetySpotCsvRowResult.Skipped(SafetySpotCsvSkipReason.NO_COORDINATE)
        }
        val purpose: String? = table.text(row, purposeHeaders)
        if (!isSecurityPurpose(purpose)) {
            return SafetySpotCsvRowResult.Skipped(SafetySpotCsvSkipReason.NOT_SECURITY_PURPOSE)
        }
        val point: SafetySpotPoint =
            SafetySpotPoint(
                type = type,
                lat = location.lat,
                lng = location.lng,
                name = table.text(row, nameHeaders),
                purpose = purpose,
                cameraCount = cameraCountOf(table, row),
                address = table.text(row, addressHeaders),
                phone = table.text(row, phoneHeaders),
                regionCode = table.text(row, REGION_CODE_HEADERS),
            )
        return SafetySpotCsvRowResult.Loaded(point)
    }

    private fun isSecurityPurpose(purpose: String?): Boolean {
        if (securityPurposes.isEmpty()) {
            return true
        }
        return purpose in securityPurposes
    }

    // 원천이 빈칸 대신 0 을 넣는 일이 있어, 0 이하는 없음으로 본다.
    private fun cameraCountOf(table: CsvTable, row: List<String>): Int? {
        val text: String? = table.text(row, cameraCountHeaders)
        if (text == null) {
            return null
        }
        val count: Int? = text.toIntOrNull()
        if (count == null || count <= 0) {
            return null
        }
        return count
    }

    private companion object {
        // 행정표준 시군구코드(5자리) 머리글은 넣지 않는다. 지역 조회가 쓰는 개방자치단체코드(7자리)와 체계가 다르다.
        val REGION_CODE_HEADERS: List<String> = listOf("개방자치단체코드", "제공기관코드")
    }
}
