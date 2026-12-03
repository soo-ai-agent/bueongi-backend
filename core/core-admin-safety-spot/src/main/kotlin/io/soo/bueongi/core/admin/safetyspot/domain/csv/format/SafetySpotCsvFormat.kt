package io.soo.bueongi.core.admin.safetyspot.domain.csv.format

import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowLoaded
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvRowSkipped
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.CsvSkipReason
import io.soo.bueongi.core.admin.safetyspot.domain.csv.model.SafetySpotCoordSystem
import io.soo.bueongi.core.admin.safetyspot.domain.csv.parser.CsvTable
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

// 시설 한 종류의 업로드 CSV 형식 — 어떤 머리글을 읽고, 어떤 행을 빼는지.
// 종류별 값은 아래 forType 한 곳에 있다. 머리글 이름은 원본 CSV 에 적힌 그대로다.
class SafetySpotCsvFormat(
    val type: SafetySpotType,
    // 위도·경도 칸이 없을 때 X·Y 칸을 읽는 좌표계다.
    private val coordSystem: SafetySpotCoordSystem,
    private val latHeaders: List<String> = listOf("위도"),
    private val lngHeaders: List<String> = listOf("경도"),
    private val nameHeaders: List<String> = emptyList(),
    private val addressHeaders: List<String> = emptyList(),
    private val purposeHeaders: List<String> = emptyList(),
    private val cameraCountHeaders: List<String> = emptyList(),
    private val phoneHeaders: List<String> = emptyList(),
    // 비어 있지 않으면 목적 칸의 값이 이 중 하나인 행만 적재한다.
    private val securityPurposes: Set<String> = emptySet(),
) {
    fun findColumns(table: CsvTable): CsvColumns {
        return CsvColumns(
            xyCoordSystem = coordSystem,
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

    // 지역 코드 칸이 비어 있으면 비운 채로 둔다. 좌표로 채우는 것은 업로드가 한다(RegionCodeFiller).
    fun readRow(row: List<String>, columns: CsvColumns): CsvRowResult {
        val location: GeoPoint? = columns.location(row)
        if (location == null) {
            return CsvRowSkipped(CsvSkipReason.NO_COORDINATE)
        }
        val skipReason: CsvSkipReason? = skipReasonOf(row, columns)
        if (skipReason != null) {
            return CsvRowSkipped(skipReason)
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
        return CsvRowLoaded(point)
    }

    private fun skipReasonOf(row: List<String>, columns: CsvColumns): CsvSkipReason? {
        if (securityPurposes.isEmpty()) {
            return null
        }
        val purpose: String? = columns.purpose(row)
        if (purpose !in securityPurposes) {
            return CsvSkipReason.NOT_SECURITY_PURPOSE
        }
        return null
    }

    companion object {
        private val X_HEADERS: List<String> = listOf("X좌표")
        private val Y_HEADERS: List<String> = listOf("Y좌표")

        // 개방자치단체코드(7자리) 머리글만 받는다 — 행정표준 시군구코드(5자리)는 체계가 달라
        // 지역 조회(RegionCodeFinder → 보안등 API)와 섞이면 어긋나므로 후보에 넣지 않는다.
        private val REGION_CODE_HEADERS: List<String> = listOf("개방자치단체코드", "제공기관코드")

        fun forType(type: SafetySpotType): SafetySpotCsvFormat {
            return when (type) {
                // 전국 CCTV 표준데이터. 방범 목적 행만 적재한다.
                SafetySpotType.CCTV ->
                    SafetySpotCsvFormat(
                        type = type,
                        coordSystem = SafetySpotCoordSystem.WGS84,
                        latHeaders = listOf("WGS84위도", "위도"),
                        lngHeaders = listOf("WGS84경도", "경도"),
                        nameHeaders = listOf("관리기관명"),
                        addressHeaders = listOf("소재지지번주소"),
                        purposeHeaders = listOf("설치목적구분"),
                        cameraCountHeaders = listOf("카메라대수"),
                        securityPurposes = setOf("생활방범", "다목적", "어린이보호", "차량방범"),
                    )
                // 가로등과 보안등은 같은 표준데이터 머리글을 쓴다.
                SafetySpotType.STREET_LAMP, SafetySpotType.SECURITY_LAMP ->
                    SafetySpotCsvFormat(
                        type = type,
                        coordSystem = SafetySpotCoordSystem.WGS84,
                        nameHeaders = listOf("보안등위치명", "관리번호"),
                        addressHeaders = listOf("설치위치", "소재지지번주소"),
                    )
                SafetySpotType.SAFEHOUSE ->
                    SafetySpotCsvFormat(
                        type = type,
                        coordSystem = SafetySpotCoordSystem.WGS84,
                        nameHeaders = listOf("업소명"),
                        addressHeaders = listOf("소재지도로명주소"),
                    )
                // 좌표가 EPSG:5179(국토지리정보원 평면좌표) X, Y 로 온다.
                SafetySpotType.POLICE ->
                    SafetySpotCsvFormat(
                        type = type,
                        coordSystem = SafetySpotCoordSystem.EPSG5179,
                        nameHeaders = listOf("시설명", "관서명"),
                        addressHeaders = listOf("주소", "소재지도로명주소"),
                        phoneHeaders = listOf("전화번호"),
                    )
                // 공공데이터포털 원본은 WGS84위도, WGS84경도, 설치위치를 쓴다. 옛 판의 X, Y(EPSG:5174)와 설치장소도 받는다.
                SafetySpotType.BELL ->
                    SafetySpotCsvFormat(
                        type = type,
                        coordSystem = SafetySpotCoordSystem.EPSG5174,
                        latHeaders = listOf("WGS84위도", "위도"),
                        lngHeaders = listOf("WGS84경도", "경도"),
                        nameHeaders = listOf("설치위치", "설치장소"),
                        addressHeaders = listOf("소재지지번주소"),
                    )
                SafetySpotType.PEDESTRIAN_SIGNAL ->
                    SafetySpotCsvFormat(
                        type = type,
                        coordSystem = SafetySpotCoordSystem.WGS84,
                        nameHeaders = listOf("신호등 종류", "신호등종류"),
                        addressHeaders = listOf("주소", "소재지지번주소"),
                    )
                SafetySpotType.CRIME_PRONE_AREA ->
                    SafetySpotCsvFormat(
                        type = type,
                        coordSystem = SafetySpotCoordSystem.WGS84,
                        nameHeaders = listOf("시설명", "지역명"),
                        addressHeaders = listOf("주소", "소재지지번주소"),
                    )
            }
        }
    }
}
