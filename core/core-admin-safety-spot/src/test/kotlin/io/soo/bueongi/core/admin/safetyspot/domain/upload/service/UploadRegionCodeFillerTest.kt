package io.soo.bueongi.core.admin.safetyspot.domain.upload.service

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvReadResult
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.reader.SafetySpotCsv
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.FakeSafetySpotSource
import io.soo.bueongi.storage.db.core.safetyspot.common.store.RegionCodeFinder
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class UploadRegionCodeFillerTest {
    @Test
    fun `지역 코드 칸이 없는 보안등 CSV 는 좌표로 찾은 지역 코드를 붙인다`() {
        val csv =
            """
            보안등위치명,소재지지번주소,위도,경도
            개천면0132,경상남도 고성군 개천면 가천리 1000-2,35.129938,128.2775089937
            """.trimIndent()

        val nearbyCctv: SafetySpotPoint = SafetySpotPoint(SafetySpotType.CCTV, lat = 35.13, lng = 128.2775, regionCode = "5340000")
        val source = FakeSafetySpotSource(mapOf(SafetySpotType.CCTV to listOf(nearbyCctv)))
        val regionCodeFiller = UploadRegionCodeFiller(RegionCodeFinder(source))

        val result: SafetySpotCsvReadResult = SafetySpotCsv.open(csv.toByteArray(), SafetySpotType.SECURITY_LAMP).readPoints()
        val points: List<SafetySpotPoint> = regionCodeFiller.fill(result.points)

        assertThat(points.single().regionCode).isEqualTo("5340000")
    }
}
