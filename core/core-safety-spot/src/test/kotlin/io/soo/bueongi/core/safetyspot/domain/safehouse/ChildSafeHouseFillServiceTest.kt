package io.soo.bueongi.core.safetyspot.domain.safehouse

import io.soo.bueongi.client.safe182.ChildSafeHouseClient
import io.soo.bueongi.client.safe182.ChildSafeHousePoint
import io.soo.bueongi.client.safe182.MapBounds
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillRegionNotFoundException
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillPage
import io.soo.bueongi.core.safetyspot.domain.fill.service.NATIONWIDE
import io.soo.bueongi.core.safetyspot.domain.safehouse.service.ChildSafeHouseFillService
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.FakeSafetySpotSource
import io.soo.bueongi.storage.db.core.safetyspot.common.store.FakeSafetySpotWriter
import io.soo.bueongi.support.util.FetchedPage
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.mockito.kotlin.mock
import org.mockito.kotlin.whenever

class ChildSafeHouseFillServiceTest {
    private val client: ChildSafeHouseClient = mock()
    private val safetySpotWriter = FakeSafetySpotWriter()
    private val cctvList: List<SafetySpotPoint> =
        listOf(
            SafetySpotPoint.of(SafetySpotType.CCTV, 37.50, 126.80, regionCode = BUCHEON),
            SafetySpotPoint.of(SafetySpotType.CCTV, 37.54, 126.76, regionCode = BUCHEON),
        )
    private val service =
        ChildSafeHouseFillService(client, safetySpotWriter, FakeSafetySpotSource(mapOf(SafetySpotType.CCTV to cctvList)))
    private val safeHouse = ChildSafeHousePoint(lat = 37.52, lng = 126.78, name = "지킴이집")

    @Test
    fun `자치단체를 주면 그 자치단체 CCTV 가 놓인 범위의 한 쪽을 받아 넣는다`() {
        whenever(client.isEnabled).thenReturn(true)
        val cctvBounds = MapBounds(minLat = 37.50, minLng = 126.76, maxLat = 37.54, maxLng = 126.80)
        whenever(client.fetchPage(1, cctvBounds)).thenReturn(FetchedPage(listOf(safeHouse), totalPages = 1, last = true))

        val page: FillPage = service.fillPage(BUCHEON, 1)

        assertThat(safetySpotWriter.appendedByScope.getValue(BUCHEON).single().name).isEqualTo("지킴이집")
        assertThat(page).isEqualTo(FillPage(received = 1, saved = 1, totalPages = 1, last = true))
    }

    @Test
    fun `전국이면 범위 없이 쪽 번호만으로 받는다`() {
        whenever(client.isEnabled).thenReturn(true)
        whenever(client.fetchPage(7, null)).thenReturn(FetchedPage(listOf(safeHouse), totalPages = 120, last = false))

        val page: FillPage = service.fillPage(NATIONWIDE, 7)

        assertThat(safetySpotWriter.appendedByScope.getValue(NATIONWIDE)).hasSize(1)
        assertThat(page.last).isFalse()
    }

    @Test
    fun `CCTV 가 없는 자치단체는 범위를 잡지 못해 예외를 던진다`() {
        whenever(client.isEnabled).thenReturn(true)

        assertThatThrownBy { service.fillPage("0000000", 1) }.isInstanceOf(FillRegionNotFoundException::class.java)
    }

    private companion object {
        const val BUCHEON: String = "3860000"
    }
}
