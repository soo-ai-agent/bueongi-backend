package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.core.enums.SafetySpotType
import jakarta.persistence.AttributeConverter
import jakarta.persistence.Converter

// type 칸에는 enum 이름이 아니라 와이어 값(cdnType, 예: emergency_bell)이 들어 있다.
@Converter(autoApply = true)
class SafetySpotTypeConverter : AttributeConverter<SafetySpotType, String> {
    override fun convertToDatabaseColumn(type: SafetySpotType): String {
        return type.cdnType
    }

    override fun convertToEntityAttribute(cdnType: String): SafetySpotType {
        return SafetySpotType.ofCdnType(cdnType) ?: error("모르는 시설 종류: $cdnType")
    }
}
