package io.soo.bueongi.core.safetyspot.domain.securitylamp.service

import io.soo.bueongi.client.datagokr.DataGoKrPoint
import io.soo.bueongi.client.datagokr.securitylamp.SecurityLampClient
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillFailedException
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillSourceDisabledException
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillPage
import io.soo.bueongi.core.safetyspot.domain.fill.service.NATIONWIDE
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.securitylamp.SecurityLampSpot
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotWriter
import io.soo.bueongi.support.util.FetchedPage
import org.springframework.stereotype.Service

@Service
class SecurityLampFillService(
    private val client: SecurityLampClient,
    private val safetySpotWriter: SafetySpotWriter,
) {
    val isEnabled: Boolean
        get() = client.isEnabled

    fun fillPage(scope: String, pageNo: Int): FillPage {
        if (!client.isEnabled) {
            throw FillSourceDisabledException(SafetySpotType.SECURITY_LAMP)
        }
        val fetched: FetchedPage<DataGoKrPoint> =
            fetchPage(scope, pageNo) ?: throw FillFailedException(SafetySpotType.SECURITY_LAMP, scope)
        val points: List<SafetySpotPoint> = toSafetySpots(fetched.items)
        val saved: Int = appendByRegion(points)
        return FillPage(received = points.size, saved = saved, totalPages = fetched.totalPages, last = fetched.last)
    }

    private fun fetchPage(scope: String, pageNo: Int): FetchedPage<DataGoKrPoint>? {
        if (scope == NATIONWIDE) {
            return client.fetchPage(pageNo, municipalityCode = null)
        }
        return client.fetchPage(pageNo, municipalityCode = scope)
    }

    // 관리자 업로드는 업로드에 든 자치단체의 API 조각을 지운다(SafetySpotWriter.replaceUpload).
    // 전국으로 받은 것도 그렇게 지워지도록 자치단체별 조각으로 나눠 넣는다.
    private fun appendByRegion(points: List<SafetySpotPoint>): Int {
        val pointsByRegion: LinkedHashMap<String, ArrayList<SafetySpotPoint>> = LinkedHashMap()
        for (point in points) {
            val region: String = point.regionCodeOrNull() ?: NATIONWIDE
            pointsByRegion.getOrPut(region) { ArrayList() }.add(point)
        }
        var saved: Int = 0
        for ((region, regionPoints) in pointsByRegion) {
            saved += safetySpotWriter.appendNew(SafetySpotType.SECURITY_LAMP, region, regionPoints)
        }
        return saved
    }

    private fun toSafetySpots(fetched: List<DataGoKrPoint>): List<SafetySpotPoint> {
        val points: ArrayList<SafetySpotPoint> = ArrayList(fetched.size)
        for (row in fetched) {
            points.add(
                SecurityLampSpot(
                    lat = row.lat,
                    lng = row.lng,
                    name = row.name,
                    openLocalGovCode = row.sigungu,
                    address = row.address,
                    phone = row.phone,
                ),
            )
        }
        return points
    }
}
