package io.soo.bueongi.core.safetyspot.domain.fill.service

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.domain.fill.error.UnsupportedFillException
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillPage
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillSource
import io.soo.bueongi.core.safetyspot.domain.fill.model.NATIONWIDE
import io.soo.bueongi.core.safetyspot.domain.police.service.PoliceFiller
import io.soo.bueongi.core.safetyspot.domain.safehouse.service.ChildSafeHouseFiller
import io.soo.bueongi.core.safetyspot.domain.securitylamp.service.SecurityLampFiller
import io.soo.bueongi.core.safetyspot.domain.streetlamp.service.StreetLampFiller
import org.springframework.stereotype.Component

// 수집기 넷에는 공통 타입이 없다. 종류로 갈리는 분기는 이 클래스에만 둔다.
@Component
class SafetySpotFiller(
    private val streetLampFiller: StreetLampFiller,
    private val policeFiller: PoliceFiller,
    private val securityLampFiller: SecurityLampFiller,
    private val childSafeHouseFiller: ChildSafeHouseFiller,
) {
    fun fillPage(type: SafetySpotType, scope: String, pageNo: Int): FillPage {
        if (type in NATIONWIDE_ONLY && scope != NATIONWIDE) {
            throw UnsupportedFillException(type, scope)
        }
        return when (type) {
            SafetySpotType.STREET_LAMP -> streetLampFiller.fillPage(pageNo)
            SafetySpotType.POLICE -> policeFiller.fillPage(pageNo)
            SafetySpotType.SECURITY_LAMP -> securityLampFiller.fillPage(scope, pageNo)
            SafetySpotType.SAFEHOUSE -> childSafeHouseFiller.fillPage(scope, pageNo)
            SafetySpotType.CCTV,
            SafetySpotType.BELL,
            SafetySpotType.PEDESTRIAN_SIGNAL,
            SafetySpotType.CRIME_PRONE_AREA,
            -> throw UnsupportedFillException(type, scope)
        }
    }

    fun listSources(): List<FillSource> {
        return listOf(
            sourceOf(SafetySpotType.STREET_LAMP, streetLampFiller.isEnabled),
            sourceOf(SafetySpotType.POLICE, policeFiller.isEnabled),
            sourceOf(SafetySpotType.SECURITY_LAMP, securityLampFiller.isEnabled),
            sourceOf(SafetySpotType.SAFEHOUSE, childSafeHouseFiller.isEnabled),
        )
    }

    private fun sourceOf(type: SafetySpotType, enabled: Boolean): FillSource {
        return FillSource(type = type, enabled = enabled, nationwideOnly = type in NATIONWIDE_ONLY)
    }

    private companion object {
        // 가로등·치안시설 원천은 지역을 골라 받을 수 없다.
        val NATIONWIDE_ONLY: Set<SafetySpotType> = setOf(SafetySpotType.STREET_LAMP, SafetySpotType.POLICE)
    }
}
