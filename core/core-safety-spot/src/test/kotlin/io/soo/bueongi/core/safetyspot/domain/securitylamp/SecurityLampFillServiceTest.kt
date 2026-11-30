package io.soo.bueongi.core.safetyspot.domain.securitylamp

import io.soo.bueongi.client.datagokr.DataGoKrPoint
import io.soo.bueongi.client.datagokr.securitylamp.SecurityLampClient
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillPage
import io.soo.bueongi.core.safetyspot.domain.fill.service.NATIONWIDE
import io.soo.bueongi.core.safetyspot.domain.securitylamp.service.SecurityLampFillService
import io.soo.bueongi.storage.db.core.safetyspot.common.store.FakeSafetySpotWriter
import io.soo.bueongi.support.util.FetchedPage
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.mockito.kotlin.mock
import org.mockito.kotlin.whenever

class SecurityLampFillServiceTest {
    private val client: SecurityLampClient = mock()
    private val safetySpotWriter = FakeSafetySpotWriter()
    private val service = SecurityLampFillService(client, safetySpotWriter)

    @Test
    fun `자치단체를 주면 그 자치단체의 한 쪽만 받아 넣는다`() {
        whenever(client.isEnabled).thenReturn(true)
        val point = DataGoKrPoint(lat = 37.52, lng = 126.81, name = "원종동 292-4", regionCode = BUCHEON)
        whenever(client.fetchPage(2, BUCHEON)).thenReturn(FetchedPage(listOf(point), totalPages = 10, last = false))

        val page: FillPage = service.fillPage(BUCHEON, 2)

        assertThat(safetySpotWriter.appendedByScope.getValue(BUCHEON).single().name).isEqualTo("원종동 292-4")
        assertThat(page).isEqualTo(FillPage(received = 1, saved = 1, totalPages = 10, last = false))
    }

    @Test
    fun `전국으로 받은 보안등은 자치단체별 조각으로 나눠 넣는다`() {
        whenever(client.isEnabled).thenReturn(true)
        val points: List<DataGoKrPoint> =
            listOf(
                DataGoKrPoint(lat = 37.52, lng = 126.81, regionCode = BUCHEON),
                DataGoKrPoint(lat = 35.54, lng = 128.49, regionCode = CHANGNYEONG),
                DataGoKrPoint(lat = 35.55, lng = 128.50, regionCode = CHANGNYEONG),
            )
        whenever(client.fetchPage(1, null)).thenReturn(FetchedPage(points, totalPages = null, last = true))

        val page: FillPage = service.fillPage(NATIONWIDE, 1)

        assertThat(safetySpotWriter.appendedByScope.getValue(BUCHEON)).hasSize(1)
        assertThat(safetySpotWriter.appendedByScope.getValue(CHANGNYEONG)).hasSize(2)
        assertThat(page.received).isEqualTo(3)
    }

    private companion object {
        const val CHANGNYEONG: String = "5410000"
        const val BUCHEON: String = "3860000"
    }
}
