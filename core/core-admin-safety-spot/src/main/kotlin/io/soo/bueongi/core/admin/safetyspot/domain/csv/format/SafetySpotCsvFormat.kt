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

        fun forType(type: SafetySpotType): SafetySpotCsvFormat {
            return when (type) {
                SafetySpotType.CCTV ->
                    SafetySpotCsvFormat(
                        type,
                        latHeaders = listOf("WGS84위도", "위도"),
                        lngHeaders = listOf("WGS84경도", "경도"),
                        nameHeaders = listOf("관리기관명"),
                        addressHeaders = listOf("소재지지번주소"),
                        purposeHeaders = listOf("설치목적구분"),
                        cameraCountHeaders = listOf("카메라대수"),
                        securityPurposes = setOf("생활방범", "다목적", "어린이보호", "차량방범"),
                    )
                SafetySpotType.STREET_LAMP, SafetySpotType.SECURITY_LAMP ->
                    SafetySpotCsvFormat(
                        type,
                        nameHeaders = listOf("보안등위치명", "관리번호"),
                        addressHeaders = listOf("설치위치", "소재지지번주소"),
                    )
                SafetySpotType.SAFEHOUSE ->
                    SafetySpotCsvFormat(
                        type,
                        nameHeaders = listOf("업소명"),
                        addressHeaders = listOf("소재지도로명주소"),
                    )
                SafetySpotType.POLICE ->
                    SafetySpotCsvFormat(
                        type,
                        xyCoordSystem = SafetySpotCoordSystem.EPSG5179,
                        nameHeaders = listOf("시설명", "관서명"),
                        addressHeaders = listOf("주소", "소재지도로명주소"),
                        phoneHeaders = listOf("전화번호"),
                    )
                // 옛 판은 위경도 대신 X, Y(EPSG:5174)와 설치장소를 쓴다.
                SafetySpotType.BELL ->
                    SafetySpotCsvFormat(
                        type,
                        xyCoordSystem = SafetySpotCoordSystem.EPSG5174,
                        latHeaders = listOf("WGS84위도", "위도"),
                        lngHeaders = listOf("WGS84경도", "경도"),
                        nameHeaders = listOf("설치위치", "설치장소"),
                        addressHeaders = listOf("소재지지번주소"),
                    )
                SafetySpotType.PEDESTRIAN_SIGNAL ->
                    SafetySpotCsvFormat(
                        type,
                        nameHeaders = listOf("신호등 종류", "신호등종류"),
                        addressHeaders = listOf("주소", "소재지지번주소"),
                    )
                SafetySpotType.CRIME_PRONE_AREA ->
                    SafetySpotCsvFormat(
                        type,
                        nameHeaders = listOf("시설명", "지역명"),
                        addressHeaders = listOf("주소", "소재지지번주소"),
                    )
            }
        }
    }
}
