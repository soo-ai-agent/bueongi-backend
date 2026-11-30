package io.soo.bueongi.core.admin.safetyspot.domain.csv.model

import io.soo.bueongi.core.admin.safetyspot.domain.csv.bell.BellCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csv.cctv.CctvCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csv.crimepronearea.CrimeProneAreaCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csv.lamp.LampCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csv.pedestriansignal.PedestrianSignalCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csv.police.PoliceCsvFormat
import io.soo.bueongi.core.admin.safetyspot.domain.csv.safehouse.SafeHouseCsvFormat
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

// 시설 한 종류의 업로드 CSV 형식 — 어떤 머리글을 읽고, 어떤 행을 빼는지.
// 종류별 내용은 domain/csv/<시설명>/ 의 하위 클래스가 갖는다. 머리글 이름은 원본 CSV 에 적힌 그대로다.
abstract class SafetySpotCsvFormat(
    val type: SafetySpotType,
    // 위도·경도 칸이 없을 때 X·Y 칸을 읽는 좌표계다.
    val coordSystem: SafetySpotCoordSystem,
    private val latHeaders: List<String> = listOf("위도"),
    private val lngHeaders: List<String> = listOf("경도"),
    private val xHeaders: List<String> = listOf("X좌표"),
    private val yHeaders: List<String> = listOf("Y좌표"),
    private val nameHeaders: List<String> = emptyList(),
    private val addressHeaders: List<String> = emptyList(),
    private val purposeHeaders: List<String> = emptyList(),
    private val cameraCountHeaders: List<String> = emptyList(),
    private val phoneHeaders: List<String> = emptyList(),
    // 개방자치단체코드(7자리) 머리글만 받는다 — 행정표준 시군구코드(5자리)는 체계가 달라
    // 지역 조회(RegionCodeFinder → 보안등 API)와 섞이면 어긋나므로 후보에 넣지 않는다.
    private val regionCodeHeaders: List<String> = listOf("개방자치단체코드", "제공기관코드"),
) {
    fun findColumns(table: CsvTable): CsvColumns {
        val latIndex: Int? = table.findColumn(latHeaders)
        val lngIndex: Int? = table.findColumn(lngHeaders)
        val hasLatLng: Boolean = latIndex != null && lngIndex != null

        // 위도·경도 칸이 있으면 이 종류의 좌표계가 무엇이든 위경도(WGS84)로 읽는다.
        var usedCoordSystem: SafetySpotCoordSystem = coordSystem
        if (hasLatLng) {
            usedCoordSystem = SafetySpotCoordSystem.WGS84
        }

        return CsvColumns(
            coordSystem = usedCoordSystem,
            latIndex = latIndex,
            lngIndex = lngIndex,
            xIndex = table.findColumn(xHeaders),
            yIndex = table.findColumn(yHeaders),
            nameIndex = table.findColumn(nameHeaders),
            addressIndex = table.findColumn(addressHeaders),
            purposeIndex = table.findColumn(purposeHeaders),
            cameraCountIndex = table.findColumn(cameraCountHeaders),
            phoneIndex = table.findColumn(phoneHeaders),
            regionCodeIndex = table.findColumn(regionCodeHeaders),
        )
    }

    // 지역 코드 칸이 비어 있으면 비운 채로 둔다. 좌표로 채우는 것은 업로드가 한다(CellRegionCodeFinder).
    fun readRow(row: List<String>, columns: CsvColumns): CsvRowResult {
        val location: GeoPoint = columns.location(row) ?: return CsvRowSkipped(CsvSkipReason.NO_COORDINATE)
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

    // 종류마다 따로 빼는 행이 있으면 하위 클래스가 이유를 돌려준다. 기본은 빼지 않는다.
    protected open fun skipReasonOf(row: List<String>, columns: CsvColumns): CsvSkipReason? {
        return null
    }

    companion object {
        fun forType(type: SafetySpotType): SafetySpotCsvFormat {
            return when (type) {
                SafetySpotType.CCTV -> CctvCsvFormat()
                SafetySpotType.STREET_LAMP, SafetySpotType.SECURITY_LAMP -> LampCsvFormat(type)
                SafetySpotType.SAFEHOUSE -> SafeHouseCsvFormat()
                SafetySpotType.POLICE -> PoliceCsvFormat()
                SafetySpotType.BELL -> BellCsvFormat()
                SafetySpotType.PEDESTRIAN_SIGNAL -> PedestrianSignalCsvFormat()
                SafetySpotType.CRIME_PRONE_AREA -> CrimeProneAreaCsvFormat()
            }
        }
    }
}
