package io.soo.bueongi.core.safetyspot.domain.police

import io.soo.bueongi.client.safemap.SafemapPoliceClient
import io.soo.bueongi.client.safemap.SafemapPolicePoint
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillFailedException
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillSourceDisabledException
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillPage
import io.soo.bueongi.core.safetyspot.domain.fill.service.NATIONWIDE
import io.soo.bueongi.core.safetyspot.domain.police.service.PoliceFillService
import io.soo.bueongi.storage.db.core.safetyspot.common.model.police.PoliceSpot
import io.soo.bueongi.storage.db.core.safetyspot.common.store.FakeSafetySpotWriter
import io.soo.bueongi.support.util.FetchedPage
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.mockito.kotlin.mock
import org.mockito.kotlin.whenever

class PoliceFillServiceTest {
    private val client: SafemapPoliceClient = mock()
    private val safetySpotWriter = FakeSafetySpotWriter()
    private val service = PoliceFillService(client, safetySpotWriter)

    @Test
    fun `받은 한 쪽의 치안시설을 전국 범위로 넣고 쪽 정보를 돌려준다`() {
        whenever(client.isEnabled).thenReturn(true)
        val point = SafemapPolicePoint(lat = 37.4981, lng = 127.0276, name = "역삼지구대", phone = "02-000-0000", sigungu = "11680")
        whenever(client.fetchPage(2)).thenReturn(FetchedPage(listOf(point), totalPages = 4, last = false))

        val page: FillPage = service.fillPage(2)

        val stored: PoliceSpot = safetySpotWriter.appendedByScope.getValue(NATIONWIDE).single() as PoliceSpot
        assertThat(stored.name).isEqualTo("역삼지구대")
        assertThat(stored.phone).isEqualTo("02-000-0000")
        assertThat(page).isEqualTo(FillPage(received = 1, saved = 1, totalPages = 4, last = false))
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
