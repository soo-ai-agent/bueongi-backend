package io.soo.bueongi.core.admin.safetyspot.domain.csvparser.format

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvSkipReason
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.support.util.csv.CsvTable
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class SafetySpotCsvFormatTest {
    private val table = CsvTable(header = listOf("위도", "경도", "관리기관명", "카메라대수"), rows = emptyList())
    private val format =
        SafetySpotCsvFormat(
            SafetySpotType.CCTV,
            nameHeaders = listOf("관리기관명"),
            addressHeaders = listOf("소재지지번주소"),
            cameraCountHeaders = listOf("카메라대수"),
            phoneHeaders = listOf("전화번호"),
        )

    private fun loaded(vararg cells: String): SafetySpotPoint {
        val result: SafetySpotCsvRowResult = format.readRow(table, cells.toList())
        return (result as SafetySpotCsvRowResult.Loaded).point
    }

    private fun skipReason(vararg cells: String): SafetySpotCsvSkipReason {
        val result: SafetySpotCsvRowResult = format.readRow(table, cells.toList())
        return (result as SafetySpotCsvRowResult.Skipped).reason
    }

    @Test
    fun `정상 행은 값을 그대로 읽는다`() {
        val point: SafetySpotPoint = loaded("37.5", "127.0", "종로구청", "4")

        assertThat(point.lat).isEqualTo(37.5)
        assertThat(point.lng).isEqualTo(127.0)
        assertThat(point.name).isEqualTo("종로구청")
        assertThat(point.cameraCount).isEqualTo(4)
    }

    @Test
    fun `카메라 대수 0 과 음수는 없음으로 본다 - 원천이 빈칸 대신 0 을 넣는다`() {
        assertThat(loaded("37.5", "127.0", "가", "0").cameraCount).isNull()
        assertThat(loaded("37.5", "127.0", "가", "-1").cameraCount).isNull()
        assertThat(loaded("37.5", "127.0", "가", "1").cameraCount).isEqualTo(1)
    }

    @Test
    fun `빈칸과 공백만 있는 칸은 없음이다`() {
        assertThat(loaded("37.5", "127.0", "", "1").name).isNull()
        assertThat(loaded("37.5", "127.0", "   ", "1").name).isNull()
        assertThat(loaded("37.5", "127.0", "  종로구청  ", "1").name).isEqualTo("종로구청")
    }

    @Test
    fun `행이 짧아 칸이 없으면 없음이다 - 마지막 칸이 잘린 행이 흔하다`() {
        val point: SafetySpotPoint = loaded("37.5", "127.0")

        assertThat(point.name).isNull()
        assertThat(point.cameraCount).isNull()
        assertThat(point.lat).isEqualTo(37.5)
    }

    @Test
    fun `머리글에 없는 칸은 언제나 없음이다`() {
        val point: SafetySpotPoint = loaded("37.5", "127.0", "가", "1")

        assertThat(point.address).isNull()
        assertThat(point.phone).isNull()
    }

    @Test
    fun `숫자가 아닌 값은 없음으로 본다`() {
        assertThat(skipReason("없음", "127.0", "가", "1")).isEqualTo(SafetySpotCsvSkipReason.NO_COORDINATE)
        assertThat(loaded("37.5", "127.0", "가", "네대").cameraCount).isNull()
    }

    @Test
    fun `위경도 칸의 좌표도 한국 범위 밖이면 뺀다 - 원본에 경도 120 같은 잘못된 줄이 있다`() {
        assertThat(skipReason("37.6238", "120.02604", "강북구청", "1")).isEqualTo(SafetySpotCsvSkipReason.NO_COORDINATE)
        assertThat(skipReason("13.27499", "126.9508", "수원시", "1")).isEqualTo(SafetySpotCsvSkipReason.NO_COORDINATE)
        assertThat(loaded("37.6238", "127.02604", "강북구청", "1").lng).isEqualTo(127.02604)
    }
}
