package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.core.enums.SafetySpotType
import jakarta.persistence.AttributeConverter
import jakarta.persistence.Converter

// type 칸에는 enum 이름이 아니라 와이어 값(code, 예: emergency_bell)이 들어 있다.
@Converter(autoApply = true)
class SafetySpotTypeConverter : AttributeConverter<SafetySpotType, String> {
    override fun convertToDatabaseColumn(type: SafetySpotType): String {
        return type.code
    }

    override fun convertToEntityAttribute(code: String): SafetySpotType {
        val type: SafetySpotType? = SafetySpotType.ofCode(code)
        if (type == null) {
            error("모르는 시설 종류: $code")
        }
        return type
    }
}
