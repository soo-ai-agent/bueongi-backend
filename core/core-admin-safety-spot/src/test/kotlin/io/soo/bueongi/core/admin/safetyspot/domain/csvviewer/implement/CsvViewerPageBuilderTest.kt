package io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.implement

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvRowResult
import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvSkipReason
import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model.CsvViewerPage
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class CsvViewerPageBuilderTest {
    private val skipped: SafetySpotCsvRowResult = SafetySpotCsvRowResult.Skipped(SafetySpotCsvSkipReason.NO_COORDINATE)

    private val loaded: SafetySpotCsvRowResult =
        SafetySpotCsvRowResult.Loaded(
            SafetySpotPoint(type = SafetySpotType.CCTV, lat = 37.5, lng = 127.0),
        )

    @Test
    fun `요청한 쪽의 행만 담고 집계는 파일 전체로 센다`() {
        val page: CsvViewerPage = fillSkippingEvenRows(CsvViewerPageBuilder(page = 1, size = 2, skippedOnly = false, keyword = ""), 5)

        assertThat(page.rows.map { it.rowNumber }).containsExactly(3, 4)
        assertThat(page.totalRows).isEqualTo(5)
        assertThat(page.matchedRows).isEqualTo(5)
    }

    @Test
    fun `빠진 행만 보기는 빠진 행으로 쪽을 나눈다`() {
        val page: CsvViewerPage = fillSkippingEvenRows(CsvViewerPageBuilder(page = 0, size = 10, skippedOnly = true, keyword = ""), 5)

        assertThat(page.rows.map { it.rowNumber }).containsExactly(2, 4)
        assertThat(page.matchedRows).isEqualTo(2)
        assertThat(page.loadedRows).isEqualTo(3)
        assertThat(page.skippedRows).isEqualTo(2)
    }

    @Test
    fun `검색어는 행 내용에 담긴 행으로만 쪽을 나누고, 집계는 그대로 파일 전체다`() {
        val builder = CsvViewerPageBuilder(page = 0, size = 10, skippedOnly = false, keyword = "종로")
        builder.add(1, listOf("서울 종로구 세종대로"), skipped)
        builder.add(2, listOf("부산 해운대구"), skipped)
        builder.add(3, listOf("서울 종로구 평창동"), skipped)
        val page: CsvViewerPage = builder.build(listOf("머리글"))

        assertThat(page.rows.map { it.rowNumber }).containsExactly(1, 3)
        assertThat(page.matchedRows).isEqualTo(2)
        assertThat(page.totalRows).isEqualTo(3)
    }

    @Test
    fun `검색어는 대소문자를 가리지 않는다`() {
        val builder = CsvViewerPageBuilder(page = 0, size = 10, skippedOnly = false, keyword = "cctv")
        builder.add(1, listOf("서울 CCTV 교차로"), skipped)
        val page: CsvViewerPage = builder.build(listOf("머리글"))

        assertThat(page.rows.map { it.rowNumber }).containsExactly(1)
    }

    private fun fillSkippingEvenRows(builder: CsvViewerPageBuilder, rowCount: Int): CsvViewerPage {
        for (rowNumber in 1..rowCount) {
            var result: SafetySpotCsvRowResult = loaded
            if (rowNumber % 2 == 0) {
                result = skipped
            }
            builder.add(rowNumber, listOf("칸"), result)
        }
        return builder.build(listOf("머리글"))
    }
}
