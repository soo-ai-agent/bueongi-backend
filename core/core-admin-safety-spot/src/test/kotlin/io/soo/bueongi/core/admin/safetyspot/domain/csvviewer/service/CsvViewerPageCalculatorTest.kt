package io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.service

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.reader.SafetySpotCsv
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerPage
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerPageRange
import io.soo.bueongi.core.enums.SafetySpotType
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class CsvViewerPageCalculatorTest {
    private val calculator: CsvViewerPageCalculator = CsvViewerPageCalculator()

    @Test
    fun `요청한 쪽의 행만 담고 집계는 파일 전체로 센다`() {
        val page: CsvViewerPage =
            calculator.calculate(EVEN_ROWS_SKIPPED, CsvViewerPageRange(page = 1, size = 2), skippedOnly = false, keyword = "")

        assertThat(page.rows.map { it.rowNumber }).containsExactly(3, 4)
        assertThat(page.totalRows).isEqualTo(5)
        assertThat(page.matchedRows).isEqualTo(5)
    }

    @Test
    fun `빠진 행만 보기는 빠진 행으로 쪽을 나눈다`() {
        val page: CsvViewerPage =
            calculator.calculate(EVEN_ROWS_SKIPPED, CsvViewerPageRange(page = 0, size = 10), skippedOnly = true, keyword = "")

        assertThat(page.rows.map { it.rowNumber }).containsExactly(2, 4)
        assertThat(page.matchedRows).isEqualTo(2)
        assertThat(page.loadedRows).isEqualTo(3)
        assertThat(page.skippedRows).isEqualTo(2)
    }

    @Test
    fun `검색어는 행 내용에 담긴 행으로만 쪽을 나누고, 집계는 그대로 파일 전체다`() {
        val csv: SafetySpotCsv = safehouseCsv("소재지도로명주소\n서울 종로구 세종대로\n부산 해운대구\n서울 종로구 평창동\n")

        val page: CsvViewerPage =
            calculator.calculate(csv, CsvViewerPageRange(page = 0, size = 10), skippedOnly = false, keyword = "종로")

        assertThat(page.rows.map { it.rowNumber }).containsExactly(1, 3)
        assertThat(page.matchedRows).isEqualTo(2)
        assertThat(page.totalRows).isEqualTo(3)
    }

    @Test
    fun `검색어는 대소문자를 가리지 않는다`() {
        val csv: SafetySpotCsv = safehouseCsv("소재지도로명주소\n서울 CCTV 교차로\n")

        val page: CsvViewerPage =
            calculator.calculate(csv, CsvViewerPageRange(page = 0, size = 10), skippedOnly = false, keyword = "cctv")

        assertThat(page.rows.map { it.rowNumber }).containsExactly(1)
    }

    private companion object {
        // 좌표가 빈 2·4번째 행은 빠지고, 나머지 세 행은 적재된다.
        val EVEN_ROWS_SKIPPED: SafetySpotCsv =
            safehouseCsv("위도,경도,업소명\n37.5,127.0,칸\n,,칸\n37.5,127.0,칸\n,,칸\n37.5,127.0,칸\n")

        fun safehouseCsv(text: String): SafetySpotCsv {
            return SafetySpotCsv.open(text.toByteArray(), SafetySpotType.SAFEHOUSE)
        }
    }
}
