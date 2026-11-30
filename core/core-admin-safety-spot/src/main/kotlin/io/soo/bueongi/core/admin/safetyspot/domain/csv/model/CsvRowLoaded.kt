package io.soo.bueongi.core.admin.safetyspot.domain.csv.model

import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

data class CsvRowLoaded(
    val point: SafetySpotPoint,
) : CsvRowResult
