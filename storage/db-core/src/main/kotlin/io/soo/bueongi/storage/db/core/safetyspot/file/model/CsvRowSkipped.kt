package io.soo.bueongi.storage.db.core.safetyspot.file.model

data class CsvRowSkipped(
    val reason: CsvSkipReason,
) : CsvRowResult
