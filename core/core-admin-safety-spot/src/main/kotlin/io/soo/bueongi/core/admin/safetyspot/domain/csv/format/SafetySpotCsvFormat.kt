package io.soo.bueongi.core.admin.safetyspot.domain.csv.format

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvSkipReason
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCoordSystem
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.support.util.csv.CsvTable

// 머리글 이름은 원본 CSV 에 적힌 그대로다.
class SafetySpotCsvFormat(
    val type: SafetySpotType,
    private val xyCoordSystem: SafetySpotCoordSystem = SafetySpotCoordSystem.WGS84,
    private val latHeaders: List<String> = listOf("위도"),
    private val lngHeaders: List<String> = listOf("경도"),
    private val nameHeaders: List<String> = emptyList(),
    private val addressHeaders: List<String> = emptyList(),
    private val purposeHeaders: List<String> = emptyList(),
    private val cameraCountHeaders: List<String> = emptyList(),
    private val phoneHeaders: List<String> = emptyList(),
    private val securityPurposes: Set<String> = emptySet(),
) {
    fun findColumns(table: CsvTable): CsvColumns {
        return CsvColumns(
            xyCoordSystem = xyCoordSystem,
            latIndex = table.findColumn(latHeaders),
            lngIndex = table.findColumn(lngHeaders),
            xIndex = table.findColumn(X_HEADERS),
            yIndex = table.findColumn(Y_HEADERS),
            nameIndex = table.findColumn(nameHeaders),
            addressIndex = table.findColumn(addressHeaders),
            purposeIndex = table.findColumn(purposeHeaders),
            cameraCountIndex = table.findColumn(cameraCountHeaders),
            phoneIndex = table.findColumn(phoneHeaders),
            regionCodeIndex = table.findColumn(REGION_CODE_HEADERS),
        )
    }

    fun readRow(row: List<String>, columns: CsvColumns): CsvRowResult {
        val location: GeoPoint? = columns.location(row)
        if (location == null) {
            return CsvRowResult.Skipped(CsvSkipReason.NO_COORDINATE)
        }
        if (!hasSecurityPurpose(row, columns)) {
            return CsvRowResult.Skipped(CsvSkipReason.NOT_SECURITY_PURPOSE)
        }
        val point: SafetySpotPoint =
            SafetySpotPoint(
                type = type,
                lat = location.lat,
                lng = location.lng,
                name = columns.name(row),
                purpose = columns.purpose(row),
                cameraCount = columns.cameraCount(row),
                address = columns.address(row),
                phone = columns.phone(row),
                regionCode = columns.regionCode(row),
            )
        return CsvRowResult.Loaded(point)
    }

    private fun hasSecurityPurpose(row: List<String>, columns: CsvColumns): Boolean {
        if (securityPurposes.isEmpty()) {
            return true
        }
        return columns.purpose(row) in securityPurposes
    }

    companion object {
        private val X_HEADERS: List<String> = listOf("X좌표")
        private val Y_HEADERS: List<String> = listOf("Y좌표")

        // 행정표준 시군구코드(5자리) 머리글은 넣지 않는다. 지역 조회가 쓰는 개방자치단체코드(7자리)와 체계가 다르다.
        private val REGION_CODE_HEADERS: List<String> = listOf("개방자치단체코드", "제공기관코드")
    }
}
