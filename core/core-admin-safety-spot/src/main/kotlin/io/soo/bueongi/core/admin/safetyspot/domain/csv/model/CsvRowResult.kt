package io.soo.bueongi.core.admin.safetyspot.domain.csv.model

import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

// CSV 한 행을 읽은 결과. 시설로 적재됐거나, 이유가 있어 빠졌다.
sealed interface CsvRowResult {
    data class Loaded(
        val point: SafetySpotPoint,
    ) : CsvRowResult

    data class Skipped(
        val reason: CsvSkipReason,
    ) : CsvRowResult
}
