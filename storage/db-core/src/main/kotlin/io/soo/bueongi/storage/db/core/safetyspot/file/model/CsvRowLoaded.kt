package io.soo.bueongi.storage.db.core.safetyspot.file.model

import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint

data class CsvRowLoaded(
    val point: SafetySpotPoint,
) : CsvRowResult
