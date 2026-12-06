package io.soo.bueongi.core.route

import io.soo.bueongi.client.tmap.TmapCoord
import io.soo.bueongi.client.tmap.TmapRoute
import io.soo.bueongi.client.tmap.TmapRouteClient
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.route.application.command.RouteFindCommand
import io.soo.bueongi.core.route.application.service.RouteOptionService
import io.soo.bueongi.core.route.domain.marker.service.RouteMarkerBuilder
import io.soo.bueongi.core.route.domain.model.SafetyPreference
import io.soo.bueongi.core.route.domain.safety.service.SafetySpotWaypointPlanner
import io.soo.bueongi.core.route.domain.service.DetourRouteFinder
import io.soo.bueongi.core.route.domain.service.RouteCandidateMerger
import io.soo.bueongi.core.route.domain.service.RouteFinder
import io.soo.bueongi.core.route.domain.service.RouteOptionAssembler
import io.soo.bueongi.core.route.domain.service.RouteTypeAssigner
import io.soo.bueongi.core.route.domain.service.RouteTypeCatalog
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.FakeSafetySpotSource
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.mockito.kotlin.any
import org.mockito.kotlin.argThat
import org.mockito.kotlin.eq
import org.mockito.kotlin.mock
import org.mockito.kotlin.never
import org.mockito.kotlin.verify
import org.mockito.kotlin.whenever

class RerouteCallBudgetTest {
    private fun commandOf(reroute: Boolean): RouteFindCommand {
        return RouteFindCommand(
            origin = GeoPoint(37.5, 127.0),
            destination = GeoPoint(37.5, 127.01),
            destinationName = "",
            safetyPreference = SafetyPreference.SAFE,
            reroute = reroute,
        )
    }

    private val source =
        FakeSafetySpotSource(
            mapOf(
                SafetySpotType.CCTV to
                    listOf(127.002, 127.004, 127.006, 127.008).map {
                        SafetySpotPoint(SafetySpotType.CCTV, 37.5, it)
                    },
            ),
        )

    private val tmapRoutes =
        listOf(
            TmapRoute("0", listOf(TmapCoord(37.5, 127.0), TmapCoord(37.5, 127.01)), 880.0, 700, emptyList()),
            TmapRoute("10", listOf(TmapCoord(37.501, 127.0), TmapCoord(37.501, 127.01)), 900.0, 600, emptyList()),
        )

    private fun tmapReturning(): TmapRouteClient {
        val tmap = mock<TmapRouteClient>()
        whenever(tmap.isEnabled).thenReturn(true)
        whenever(tmap.fetch(any(), any(), any(), any(), eq(emptyList()))).thenReturn(tmapRoutes.first())
        whenever(tmap.fetch(any(), any(), any(), any(), argThat { isNotEmpty() })).thenReturn(tmapRoutes.first())
        return tmap
    }

    private fun serviceOf(tmap: TmapRouteClient): RouteOptionService {
        val routeFinder = RouteFinder(tmap)
        return RouteOptionService(
            routeFinder = routeFinder,
            detourRouteFinder = DetourRouteFinder(routeFinder, SafetySpotWaypointPlanner(source)),
            candidateMerger = RouteCandidateMerger(),
            typeAssigner = RouteTypeAssigner(nightScorer(source)),
            assembler = RouteOptionAssembler(RouteMarkerBuilder(source), RouteTypeCatalog()),
        )
    }

    @Test
    fun `재탐색은 우회 후보를 부르지 않는다`() {
        val tmap = tmapReturning()

        serviceOf(tmap).find(commandOf(reroute = true))

        verify(tmap, never()).fetch(any(), any(), any(), any(), argThat { isNotEmpty() })
    }

    @Test
    fun `처음 찾는 요청은 우회 후보를 그대로 부른다`() {
        val tmap = tmapReturning()

        serviceOf(tmap).find(commandOf(reroute = false))

        verify(tmap, org.mockito.kotlin.atLeastOnce()).fetch(any(), any(), any(), any(), argThat { isNotEmpty() })
    }

    @Test
    fun `재탐색도 걸을 수 있는 경로를 돌려준다`() {
        val result = serviceOf(tmapReturning()).find(commandOf(reroute = true))

        assertThat(result).isNotEmpty()
        assertThat(result.first().candidate.path).isNotEmpty()
    }
}
