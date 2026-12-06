package io.soo.bueongi.core.safetyspot.domain.fill.service

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill
import io.soo.bueongi.storage.db.core.safetyspot.postgis.store.SafetySpotFillRepository
import org.springframework.stereotype.Component
import java.time.Clock

@Component
class SafetySpotFillFinder(
    private val fills: SafetySpotFillRepository,
    private val clock: Clock,
) {
    fun getStartingPoint(type: SafetySpotType, scope: String, restart: Boolean): SafetySpotFill {
        if (restart) {
            return SafetySpotFill.start(type, scope, clock.instant())
        }
        return fills.findByTypeCodeAndScope(type.code, scope) ?: SafetySpotFill.start(type, scope, clock.instant())
    }

    fun listByType(type: SafetySpotType): List<SafetySpotFill> {
        return fills.findByTypeCodeOrderByUpdatedAtDesc(type.code)
    }
}
