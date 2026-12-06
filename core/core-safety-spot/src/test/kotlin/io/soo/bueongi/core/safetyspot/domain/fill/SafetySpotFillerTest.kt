package io.soo.bueongi.core.safetyspot.domain.fill

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.domain.fill.error.UnsupportedFillException
import io.soo.bueongi.core.safetyspot.domain.fill.model.NATIONWIDE
import io.soo.bueongi.core.safetyspot.domain.fill.service.SafetySpotFiller
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.mockito.kotlin.mock

class SafetySpotFillerTest {
    private val filler: SafetySpotFiller = SafetySpotFiller(mock(), mock(), mock(), mock())

    @Test
    fun `전국으로만 받는 가로등에 자치단체를 주면 거절한다`() {
        assertThatThrownBy { filler.fillPage(SafetySpotType.STREET_LAMP, "3110000", pageNo = 1) }
            .isInstanceOf(UnsupportedFillException::class.java)
    }

    @Test
    fun `외부 API 가 없는 종류는 거절한다`() {
        assertThatThrownBy { filler.fillPage(SafetySpotType.CCTV, NATIONWIDE, pageNo = 1) }
            .isInstanceOf(UnsupportedFillException::class.java)
    }
}
