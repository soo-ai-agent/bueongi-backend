package io.soo.bueongi.core.safetyspot.domain.streetlamp

import io.soo.bueongi.client.safetydata.streetlamp.StreetLampClient
import io.soo.bueongi.client.safetydata.streetlamp.StreetLampPoint
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillFailedException
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillSourceDisabledException
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillPage
import io.soo.bueongi.core.safetyspot.domain.fill.service.NATIONWIDE
import io.soo.bueongi.core.safetyspot.domain.streetlamp.service.StreetLampFillService
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.FakeSafetySpotWriter
import io.soo.bueongi.support.util.FetchedPage
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.mockito.kotlin.mock
import org.mockito.kotlin.whenever

class StreetLampFillServiceTest {
    private val client: StreetLampClient = mock()
    private val safetySpotWriter = FakeSafetySpotWriter()
    private val service = StreetLampFillService(client, safetySpotWriter)

    @Test
    fun `받은 한 쪽의 가로등을 전국 범위로 넣고 쪽 정보를 돌려준다`() {
        whenever(client.isEnabled).thenReturn(true)
        val points: List<StreetLampPoint> =
            listOf(
                StreetLampPoint(lat = 37.4979, lng = 127.0276, address = "역삼동", regionCode = "11680"),
                StreetLampPoint(lat = 37.4988, lng = 127.0301),
            )
        whenever(client.fetchPage(1)).thenReturn(FetchedPage(points, totalPages = 1, last = true))

        val page: FillPage = service.fillPage(1)

        val stored: List<SafetySpotPoint> = safetySpotWriter.appendedByScope.getValue(NATIONWIDE)
        assertThat(stored.first().type).isEqualTo(SafetySpotType.STREET_LAMP)
        assertThat(stored.first().address).isEqualTo("역삼동")
        assertThat(page).isEqualTo(FillPage(received = 2, saved = 2, totalPages = 1, last = true))
    }

    @Test
    fun `인증키가 없으면 받지 않고 예외를 던진다`() {
        whenever(client.isEnabled).thenReturn(false)

        assertThatThrownBy { service.fillPage(1) }.isInstanceOf(FillSourceDisabledException::class.java)
    }

    @Test
    fun `수집이 실패하면 아무것도 넣지 않고 예외를 던진다`() {
        whenever(client.isEnabled).thenReturn(true)
        whenever(client.fetchPage(1)).thenReturn(null)

        assertThatThrownBy { service.fillPage(1) }.isInstanceOf(FillFailedException::class.java)
        assertThat(safetySpotWriter.appendedByScope).isEmpty()
    }
}
