package io.soo.bueongi.core.route

import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import io.soo.bueongi.client.tmap.NavStep
import io.soo.bueongi.client.tmap.TmapCoord
import io.soo.bueongi.client.tmap.TmapRoute
import io.soo.bueongi.client.tmap.TmapRouteClient
import io.soo.bueongi.core.common.request.LatLng
import io.soo.bueongi.core.common.request.NamedLatLng
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.route.api.request.RouteRequest
import io.soo.bueongi.core.route.domain.marker.service.RouteMarkerBuilder
import io.soo.bueongi.core.route.domain.safety.service.SafetySpotWaypointPlanner
import io.soo.bueongi.core.route.domain.service.RouteCandidateMerger
import io.soo.bueongi.core.route.domain.service.RouteFinder
import io.soo.bueongi.core.route.domain.service.RouteOptionAssembler
import io.soo.bueongi.core.route.domain.service.RouteOptionService
import io.soo.bueongi.core.route.domain.service.RouteTypeAssigner
import io.soo.bueongi.core.route.domain.service.RouteTypeCatalog
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.FakeSafetySpotSource
import org.junit.jupiter.api.Test
import org.mockito.kotlin.any
import org.mockito.kotlin.argThat
import org.mockito.kotlin.eq
import org.mockito.kotlin.mock
import org.mockito.kotlin.whenever
import java.io.File

// 임시: 리팩터링 전후 응답 JSON 이 글자 그대로 같은지 대조하려고 만든 파일. 끝나면 지운다.
class ZzJsonSnapshotTmpTest {
    private val mapper = jacksonObjectMapper()

    private fun run(tmap: TmapRouteClient, source: FakeSafetySpotSource, reroute: Boolean, preference: String): String {
        val service =
            RouteOptionService(
                routeFinder = RouteFinder(tmap),
                waypointPlanner = SafetySpotWaypointPlanner(source),
                candidateMerger = RouteCandidateMerger(),
                typeAssigner = RouteTypeAssigner(nightScorer(source)),
                assembler = RouteOptionAssembler(RouteMarkerBuilder(source), RouteTypeCatalog()),
            )
        val request =
            RouteRequest(
                rawOrigin = LatLng(37.5, 127.0),
                rawDestination = NamedLatLng(37.5, 127.01, "  집  "),
                rawRouteType = "safe",
                rawSafetyPreference = preference,
                reroute = reroute,
            )
        return try {
            mapper.writeValueAsString(service.find(request))
        } catch (e: RuntimeException) {
            "EXCEPTION ${e.javaClass.name}: ${e.message}"
        }
    }

    private fun line(lat: Double, vararg lngs: Double): List<TmapCoord> = lngs.map { TmapCoord(lat, it) }

    private fun steps(): List<NavStep> =
        listOf(
            NavStep(0, 37.5, 127.0, "출발", 200, 10, 8, "SP"),
            NavStep(1, 37.5, 127.005, "좌회전", 12, 300, 240, "GP"),
            NavStep(2, 37.5, 127.01, "도착", 201, 0, 0, "EP"),
        )

    private fun spots(type: SafetySpotType, lat: Double, vararg lngs: Double): List<SafetySpotPoint> =
        lngs.mapIndexed { i, lng ->
            SafetySpotPoint(
                type,
                lat,
                lng,
                name = "${type.code}-$i",
                address = "주소 $i",
                phone = "02-000-000$i",
                purpose = "방범",
                cameraCount = i + 1,
            )
        }

    private val cctvOnly = FakeSafetySpotSource(mapOf(SafetySpotType.CCTV to spots(SafetySpotType.CCTV, 37.5, 127.002, 127.004, 127.006, 127.008)))

    private val rich =
        FakeSafetySpotSource(
            mapOf(
                SafetySpotType.CCTV to
                    spots(SafetySpotType.CCTV, 37.5, 127.001, 127.002, 127.003, 127.004, 127.005, 127.006, 127.007, 127.008, 127.009) +
                    spots(SafetySpotType.CCTV, 37.5101, 127.003, 127.006),
                SafetySpotType.STREET_LAMP to spots(SafetySpotType.STREET_LAMP, 37.50005, 127.001, 127.002, 127.003, 127.004, 127.005, 127.006, 127.007, 127.008),
                SafetySpotType.SECURITY_LAMP to spots(SafetySpotType.SECURITY_LAMP, 37.49995, 127.0015, 127.0035, 127.0055),
                SafetySpotType.BELL to spots(SafetySpotType.BELL, 37.5001, 127.0045, 127.0075),
                SafetySpotType.SAFEHOUSE to spots(SafetySpotType.SAFEHOUSE, 37.5001, 127.0052),
                SafetySpotType.POLICE to spots(SafetySpotType.POLICE, 37.4999, 127.0061),
                SafetySpotType.PEDESTRIAN_SIGNAL to spots(SafetySpotType.PEDESTRIAN_SIGNAL, 37.5, 127.0033),
                SafetySpotType.CRIME_PRONE_AREA to spots(SafetySpotType.CRIME_PRONE_AREA, 37.5003, 127.0044),
            ),
        )

    private val empty = FakeSafetySpotSource()

    private fun tmap(base: List<TmapRoute?>, detour: List<TmapRoute?>): TmapRouteClient {
        val tmap = mock<TmapRouteClient>()
        var stub = whenever(tmap.fetch(any(), any(), any(), any(), eq(emptyList())))
        for (route in base) {
            stub = stub.thenReturn(route)
        }
        var detourStub = whenever(tmap.fetch(any(), any(), any(), any(), argThat { isNotEmpty() }))
        for (route in detour) {
            detourStub = detourStub.thenReturn(route)
        }
        return tmap
    }

    private val r0 = TmapRoute("0", line(37.5, 127.0, 127.005, 127.01), 880.0, 700, steps())
    private val r4 = TmapRoute("4", line(37.51, 127.0, 127.01), 900.0, 600, emptyList())
    private val r10 = TmapRoute("10", line(37.52, 127.0, 127.01), 920.0, 750, steps())
    private val short20 = TmapRoute("0", line(37.5, 127.0, 127.01), 20.0, 20, emptyList())
    private val short89 = TmapRoute("4", line(37.51, 127.0, 127.01), 1234.0, 89, emptyList())
    private val short90 = TmapRoute("10", line(37.52, 127.0, 127.01), 12345.6, 90, emptyList())
    private val detourOk = TmapRoute("0", line(37.53, 127.0, 127.01), 1000.0, 1500, steps())
    private val detourFar = TmapRoute("0", line(37.53, 127.0, 127.01), 2000.0, 1500, emptyList())
    private val detourMid = TmapRoute("0", line(37.54, 127.0, 127.01), 1150.0, 1400, emptyList())

    @Test
    fun dump() {
        val out = StringBuilder()

        fun add(name: String, json: String) {
            out.append("## ").append(name).append('\n').append(json).append('\n')
        }
        add("cctv-two-routes", run(tmap(listOf(r0, r4), listOf(null)), cctvOnly, false, "safe"))
        add("cctv-three-routes-detour-ok", run(tmap(listOf(r0, r4, r10), listOf(detourOk)), cctvOnly, false, "safe"))
        add("cctv-detour-far", run(tmap(listOf(r0), listOf(detourFar)), cctvOnly, false, "safe"))
        add("rich-balanced-mid-detour", run(tmap(listOf(r0, r4, r10), listOf(detourMid, detourOk, detourFar)), rich, false, "balanced"))
        add("rich-safe-mid-detour", run(tmap(listOf(r0, r4, r10), listOf(detourMid, detourOk, detourFar)), rich, false, "safe"))
        add("rich-safest-mid-detour", run(tmap(listOf(r0, r4, r10), listOf(detourFar, detourMid, detourOk)), rich, false, "safest"))
        add("rich-reroute", run(tmap(listOf(r0, r4, r10), listOf(detourOk)), rich, true, "safe"))
        add("rich-first-null", run(tmap(listOf(null, r4, r10), listOf(detourOk)), rich, false, "safe"))
        add("empty-source-no-score", run(tmap(listOf(r0, r4, r10), listOf(detourOk)), empty, false, "safe"))
        add("short-times", run(tmap(listOf(short20, short89, short90), listOf(null)), rich, false, "safe"))
        add("single-route", run(tmap(listOf(r0, null, null), listOf(null)), rich, false, "nope"))
        add("all-null", run(tmap(listOf(null, null, null), listOf(null)), rich, false, "safe"))
        add("detour-safe-ok", run(tmap(listOf(r0), listOf(detourOk)), cctvOnly, false, "safe"))
        add("detour-balanced-mid", run(tmap(listOf(r0), listOf(detourMid)), rich, false, "balanced"))
        add("detour-safe-mid", run(tmap(listOf(r0), listOf(detourMid)), rich, false, "safe"))
        add("detour-safest-far", run(tmap(listOf(r0), listOf(detourFar, detourMid)), rich, false, "safest"))
        add("detour-seq", run(tmap(listOf(r0, null, null), listOf(detourFar, detourMid, detourOk)), rich, false, "safest"))
        add("detour-reroute", run(tmap(listOf(r0), listOf(detourOk)), cctvOnly, true, "safe"))

        File(OUT).writeText(out.toString())
    }

    companion object {
        private const val OUT: String = "/tmp/claude-0/s/207884063310/scratchpad/route-json-before.txt"
    }
}
