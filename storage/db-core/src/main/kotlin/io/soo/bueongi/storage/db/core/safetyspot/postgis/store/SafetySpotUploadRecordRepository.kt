package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotUploadRecord
import org.springframework.data.jpa.repository.JpaRepository

interface SafetySpotUploadRecordRepository : JpaRepository<SafetySpotUploadRecord, String>
