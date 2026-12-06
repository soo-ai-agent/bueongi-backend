package io.soo.bueongi.core.admin.safetyspot.application.status.service

import io.soo.bueongi.core.admin.safetyspot.domain.status.model.StatusTypeSummary
import io.soo.bueongi.core.admin.safetyspot.domain.status.service.StatusTypeSummaryFinder
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
class StatusService(
    private val statusTypeSummaryFinder: StatusTypeSummaryFinder,
) {
    @Transactional(readOnly = true)
    fun list(): List<StatusTypeSummary> {
        return statusTypeSummaryFinder.list()
    }
}
