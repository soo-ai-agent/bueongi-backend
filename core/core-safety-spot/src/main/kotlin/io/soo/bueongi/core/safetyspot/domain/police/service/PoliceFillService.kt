package io.soo.bueongi.core.safetyspot.domain.police.service

import io.soo.bueongi.client.safemap.SafemapPoliceClient
import io.soo.bueongi.client.safemap.SafemapPolicePoint
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillFailedException
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillSourceDisabledException
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillPage
import io.soo.bueongi.core.safetyspot.domain.fill.service.NATIONWIDE
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotWriter
import io.soo.bueongi.support.util.FetchedPage
import org.springframework.stereotype.Service

@Service
class PoliceFillService(
    private val client: SafemapPoliceClient,
    private val safetySpotWriter: SafetySpotWriter,
) {
    val isEnabled: Boolean
        get() = client.isEnabled

    fun fillPage(pageNo: Int): FillPage {
        if (!client.isEnabled) {
            throw FillSourceDisabledException(SafetySpotType.POLICE)
        }
        val fetched: FetchedPage<SafemapPolicePoint>? = client.fetchPage(pageNo)
        if (fetched == null) {
            throw FillFailedException(SafetySpotType.POLICE, NATIONWIDE)
        }
        val points: List<SafetySpotPoint> = toSafetySpots(fetched.items)
        val saved: Int = safetySpotWriter.appendNew(SafetySpotType.POLICE, NATIONWIDE, points)
        return FillPage(received = points.size, saved = saved, totalPages = fetched.totalPages, last = fetched.last)
    }

    private fun toSafetySpots(fetched: List<SafemapPolicePoint>): List<SafetySpotPoint> {
        val points: ArrayList<SafetySpotPoint> = ArrayList(fetched.size)
        for (row in fetched) {
            points.add(
                SafetySpotPoint(
                    type = SafetySpotType.POLICE,
                    lat = row.lat,
                    lng = row.lng,
                    name = row.name,
                    regionCode = row.regionCode,
                    address = row.address,
                    phone = row.phone,
                ),
            )
        }
        return points
    }
}
