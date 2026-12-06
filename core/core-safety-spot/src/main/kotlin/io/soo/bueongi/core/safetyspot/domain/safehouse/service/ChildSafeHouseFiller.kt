package io.soo.bueongi.core.safetyspot.domain.safehouse.service

import io.soo.bueongi.client.safe182.ChildSafeHouseClient
import io.soo.bueongi.client.safe182.ChildSafeHousePoint
import io.soo.bueongi.client.safe182.MapBounds
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillFailedException
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillRegionNotFoundException
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillSourceDisabledException
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillPage
import io.soo.bueongi.core.safetyspot.domain.fill.model.NATIONWIDE
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotSource
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotWriter
import io.soo.bueongi.support.util.FetchedPage
import org.springframework.stereotype.Component

@Component
class ChildSafeHouseFiller(
    private val client: ChildSafeHouseClient,
    private val safetySpotWriter: SafetySpotWriter,
    private val safetySpots: SafetySpotSource,
) {
    val isEnabled: Boolean
        get() = client.isEnabled

    fun fillPage(scope: String, pageNo: Int): FillPage {
        if (!client.isEnabled) {
            throw FillSourceDisabledException(SafetySpotType.SAFEHOUSE)
        }
        val fetched: FetchedPage<ChildSafeHousePoint>? = client.fetchPage(pageNo, boundsOf(scope))
        if (fetched == null) {
            throw FillFailedException(SafetySpotType.SAFEHOUSE, scope)
        }
        val points: List<SafetySpotPoint> = toSafetySpots(fetched.items)
        val saved: Int = safetySpotWriter.appendNew(SafetySpotType.SAFEHOUSE, scope, points)
        return FillPage(received = points.size, saved = saved, totalPages = fetched.totalPages, last = fetched.last)
    }

    // 원천은 지역 코드를 안 받고 사각 범위만 받는다. 전국은 범위 없이(null) 받고, 자치단체는 그 자치단체 CCTV 들이
    // 놓인 범위로 잡는다(CCTV 는 전국에 고르게 많고 원천이 개방자치단체코드를 준다 — RegionCodeFinder 와 같은 기준).
    private fun boundsOf(scope: String): MapBounds? {
        if (scope == NATIONWIDE) {
            return null
        }
        val cctvList: List<SafetySpotPoint> = safetySpots.findByRegion(SafetySpotType.CCTV, scope)
        if (cctvList.isEmpty()) {
            throw FillRegionNotFoundException(scope)
        }
        return cctvList.toBounds()
    }

    private fun toSafetySpots(fetched: List<ChildSafeHousePoint>): List<SafetySpotPoint> {
        val points: ArrayList<SafetySpotPoint> = ArrayList(fetched.size)
        for (row in fetched) {
            points.add(
                SafetySpotPoint(
                    type = SafetySpotType.SAFEHOUSE,
                    lat = row.lat,
                    lng = row.lng,
                    name = row.name,
                    address = row.address,
                    phone = row.phone,
                ),
            )
        }
        return points
    }
}

private fun List<SafetySpotPoint>.toBounds(): MapBounds {
    return MapBounds(
        minLat = minOf { it.lat },
        minLng = minOf { it.lng },
        maxLat = maxOf { it.lat },
        maxLng = maxOf { it.lng },
    )
}
