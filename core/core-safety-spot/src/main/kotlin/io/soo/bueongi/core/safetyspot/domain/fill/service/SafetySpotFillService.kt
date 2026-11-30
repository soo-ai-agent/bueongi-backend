package io.soo.bueongi.core.safetyspot.domain.fill.service

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.api.response.SafetySpotFillResponse
import io.soo.bueongi.core.safetyspot.api.response.SafetySpotFillStatusResponse
import io.soo.bueongi.core.safetyspot.domain.fill.error.InvalidMaxCallsException
import io.soo.bueongi.core.safetyspot.domain.fill.error.UnsupportedFillException
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillPage
import io.soo.bueongi.core.safetyspot.domain.police.service.PoliceFillService
import io.soo.bueongi.core.safetyspot.domain.safehouse.service.ChildSafeHouseFillService
import io.soo.bueongi.core.safetyspot.domain.securitylamp.service.SecurityLampFillService
import io.soo.bueongi.core.safetyspot.domain.streetlamp.service.StreetLampFillService
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill
import io.soo.bueongi.storage.db.core.safetyspot.postgis.store.SafetySpotFillRepository
import org.springframework.stereotype.Service
import java.time.Clock

@Service
class SafetySpotFillService(
    private val streetLampFill: StreetLampFillService,
    private val policeFill: PoliceFillService,
    private val securityLampFill: SecurityLampFillService,
    private val childSafeHouseFill: ChildSafeHouseFillService,
    private val fills: SafetySpotFillRepository,
    private val clock: Clock,
) {
    // 외부 API 를 maxCalls 번까지만 부른다. 한 쪽을 받을 때마다 위치를 저장해, 도중에 실패해도 다음 실행이 그다음 쪽부터 잇는다.
    fun fill(type: SafetySpotType, scope: String, maxCalls: Int, restart: Boolean): SafetySpotFillResponse {
        if (maxCalls < 1 || maxCalls > MAX_CALLS_LIMIT) {
            throw InvalidMaxCallsException(maxCalls, MAX_CALLS_LIMIT)
        }
        var fill: SafetySpotFill = startingPoint(type, scope, restart)
        var calls: Int = 0
        var received: Int = 0
        var saved: Int = 0
        while (calls < maxCalls && !fill.completed) {
            val page: FillPage = fillPage(type, scope, fill.nextPage)
            calls += 1
            received += page.received
            saved += page.saved
            fill = fill.afterPage(page.received, page.saved, page.totalPages, page.last, clock.instant())
            fills.save(fill)
        }
        return SafetySpotFillResponse.from(fill, calls, received, saved)
    }

    fun list(): List<SafetySpotFillStatusResponse> {
        return listOf(
            statusOf(SafetySpotType.STREET_LAMP, streetLampFill.isEnabled),
            statusOf(SafetySpotType.POLICE, policeFill.isEnabled),
            statusOf(SafetySpotType.SECURITY_LAMP, securityLampFill.isEnabled),
            statusOf(SafetySpotType.SAFEHOUSE, childSafeHouseFill.isEnabled),
        )
    }

    private fun startingPoint(type: SafetySpotType, scope: String, restart: Boolean): SafetySpotFill {
        if (restart) {
            return SafetySpotFill.start(type, scope, clock.instant())
        }
        return fills.findByTypeCodeAndScope(type.code, scope) ?: SafetySpotFill.start(type, scope, clock.instant())
    }

    private fun fillPage(type: SafetySpotType, scope: String, pageNo: Int): FillPage {
        if (type in NATIONWIDE_ONLY && scope != NATIONWIDE) {
            throw UnsupportedFillException(type, scope)
        }
        return when (type) {
            SafetySpotType.STREET_LAMP -> streetLampFill.fillPage(pageNo)
            SafetySpotType.POLICE -> policeFill.fillPage(pageNo)
            SafetySpotType.SECURITY_LAMP -> securityLampFill.fillPage(scope, pageNo)
            SafetySpotType.SAFEHOUSE -> childSafeHouseFill.fillPage(scope, pageNo)
            SafetySpotType.CCTV,
            SafetySpotType.BELL,
            SafetySpotType.PEDESTRIAN_SIGNAL,
            SafetySpotType.CRIME_PRONE_AREA,
            -> throw UnsupportedFillException(type, scope)
        }
    }

    private fun statusOf(type: SafetySpotType, enabled: Boolean): SafetySpotFillStatusResponse {
        val typeFills: List<SafetySpotFill> = fills.findByTypeCodeOrderByUpdatedAtDesc(type.code)
        return SafetySpotFillStatusResponse.from(type, enabled, type in NATIONWIDE_ONLY, typeFills)
    }

    private companion object {
        // 요청 하나가 끝날 때까지 기다리는 방식이라, 잘못 넣은 큰 수로 오래 붙잡히지 않게 막는다.
        const val MAX_CALLS_LIMIT: Int = 100

        // 가로등·치안시설 원천은 지역을 골라 받을 수 없다.
        val NATIONWIDE_ONLY: Set<SafetySpotType> = setOf(SafetySpotType.STREET_LAMP, SafetySpotType.POLICE)
    }
}
