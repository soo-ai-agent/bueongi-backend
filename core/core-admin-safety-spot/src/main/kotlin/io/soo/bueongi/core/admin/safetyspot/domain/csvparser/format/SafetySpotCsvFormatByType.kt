package io.soo.bueongi.core.admin.safetyspot.domain.csvparser.format

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvCoordSystem
import io.soo.bueongi.core.enums.SafetySpotType

fun csvFormatOf(type: SafetySpotType): SafetySpotCsvFormat {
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
                xyCoordSystem = SafetySpotCsvCoordSystem.EPSG5179,
                nameHeaders = listOf("시설명", "관서명"),
                addressHeaders = listOf("주소", "소재지도로명주소"),
                phoneHeaders = listOf("전화번호"),
            )
        // 옛 판은 위경도 대신 X, Y(EPSG:5174)와 설치장소를 쓴다.
        SafetySpotType.BELL ->
            SafetySpotCsvFormat(
                type,
                xyCoordSystem = SafetySpotCsvCoordSystem.EPSG5174,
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
