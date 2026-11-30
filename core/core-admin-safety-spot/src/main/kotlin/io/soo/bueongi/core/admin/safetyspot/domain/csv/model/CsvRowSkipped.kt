package io.soo.bueongi.core.admin.safetyspot.domain.csv.model

data class CsvRowSkipped(
    val reason: CsvSkipReason,
) : CsvRowResult
