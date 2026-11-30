package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotOrigin
import jakarta.persistence.AttributeConverter
import jakarta.persistence.Converter

// origin 칸에는 enum 이름이 아니라 code(upload, api)가 들어 있다.
@Converter(autoApply = true)
class SafetySpotOriginConverter : AttributeConverter<SafetySpotOrigin, String> {
    override fun convertToDatabaseColumn(origin: SafetySpotOrigin): String {
        return origin.code
    }

    override fun convertToEntityAttribute(code: String): SafetySpotOrigin {
        for (origin in SafetySpotOrigin.entries) {
            if (origin.code == code) {
                return origin
            }
        }
        error("모르는 출처: $code")
    }
}
