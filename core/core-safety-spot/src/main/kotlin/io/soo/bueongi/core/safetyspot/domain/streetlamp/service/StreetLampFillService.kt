package io.soo.bueongi.core.safetyspot.domain.streetlamp.service

import io.soo.bueongi.client.safetydata.streetlamp.StreetLampClient
import io.soo.bueongi.client.safetydata.streetlamp.StreetLampPoint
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
class StreetLampFillService(
    private val client: StreetLampClient,
    private val safetySpotWriter: SafetySpotWriter,
) {
    val isEnabled: Boolean
        get() = client.isEnabled

    fun fillPage(pageNo: Int): FillPage {
        if (!client.isEnabled) {
            throw FillSourceDisabledException(SafetySpotType.STREET_LAMP)
        }
        val fetched: FetchedPage<StreetLampPoint>? = client.fetchPage(pageNo)
        if (fetched == null) {
            throw FillFailedException(SafetySpotType.STREET_LAMP, NATIONWIDE)
        }
        val points: List<SafetySpotPoint> = toSafetySpots(fetched.items)
        val saved: Int = safetySpotWriter.appendNew(SafetySpotType.STREET_LAMP, NATIONWIDE, points)
        return FillPage(received = points.size, saved = saved, totalPages = fetched.totalPages, last = fetched.last)
    }

    private fun toSafetySpots(fetched: List<StreetLampPoint>): List<SafetySpotPoint> {
        val points: ArrayList<SafetySpotPoint> = ArrayList(fetched.size)
        for (row in fetched) {
            points.add(
                SafetySpotPoint(
                    type = SafetySpotType.STREET_LAMP,
                    lat = row.lat,
                    lng = row.lng,
                    regionCode = row.regionCode,
                    address = row.address,
                ),
            )
        }
        return points
    }
}
