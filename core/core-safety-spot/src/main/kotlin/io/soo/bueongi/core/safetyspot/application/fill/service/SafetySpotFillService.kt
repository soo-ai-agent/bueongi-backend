package io.soo.bueongi.core.safetyspot.application.fill.service

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.domain.fill.error.InvalidMaxCallsException
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillPage
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillSource
import io.soo.bueongi.core.safetyspot.domain.fill.model.SafetySpotFillResult
import io.soo.bueongi.core.safetyspot.domain.fill.model.SafetySpotFillStatus
import io.soo.bueongi.core.safetyspot.domain.fill.service.SafetySpotFillFinder
import io.soo.bueongi.core.safetyspot.domain.fill.service.SafetySpotFillUpdater
import io.soo.bueongi.core.safetyspot.domain.fill.service.SafetySpotFiller
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
class SafetySpotFillService(
    private val safetySpotFiller: SafetySpotFiller,
    private val fillFinder: SafetySpotFillFinder,
    private val fillUpdater: SafetySpotFillUpdater,
) {
    // 외부 API 를 maxCalls 번까지만 부른다. 한 쪽을 받을 때마다 위치를 저장해, 도중에 실패해도 다음 실행이 그다음 쪽부터 잇는다.
    // 쪽마다 외부 API 를 부르고 그 사이에 위치를 저장해야 하므로 트랜잭션으로 묶지 않는다.
    fun fill(type: SafetySpotType, scope: String, maxCalls: Int, restart: Boolean): SafetySpotFillResult {
        if (maxCalls < 1 || maxCalls > MAX_CALLS_LIMIT) {
            throw InvalidMaxCallsException(maxCalls, MAX_CALLS_LIMIT)
        }
        var fill: SafetySpotFill = fillFinder.getStartingPoint(type, scope, restart)
        var calls: Int = 0
        var received: Int = 0
        var saved: Int = 0
        while (calls < maxCalls && !fill.completed) {
            val page: FillPage = safetySpotFiller.fillPage(type, scope, fill.nextPage)
            calls += 1
            received += page.received
            saved += page.saved
            fill = fillUpdater.recordPage(fill, page)
        }
        return SafetySpotFillResult(fill = fill, calls = calls, received = received, saved = saved)
    }

    @Transactional(readOnly = true)
    fun list(): List<SafetySpotFillStatus> {
        val sources: List<FillSource> = safetySpotFiller.listSources()
        val statuses: ArrayList<SafetySpotFillStatus> = ArrayList(sources.size)
        for (source in sources) {
            val fills: List<SafetySpotFill> = fillFinder.listByType(source.type)
            statuses.add(SafetySpotFillStatus(source = source, fills = fills))
        }
        return statuses
    }

    private companion object {
        // 요청 하나가 끝날 때까지 기다리는 방식이라, 잘못 넣은 큰 수로 오래 붙잡히지 않게 막는다.
        const val MAX_CALLS_LIMIT: Int = 100
    }
}
