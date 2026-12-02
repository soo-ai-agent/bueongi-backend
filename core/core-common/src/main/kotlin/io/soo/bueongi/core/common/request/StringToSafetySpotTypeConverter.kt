package io.soo.bueongi.core.common.request

import io.soo.bueongi.core.common.error.UnknownSafetySpotTypeException
import io.soo.bueongi.core.enums.SafetySpotType
import org.springframework.core.convert.converter.Converter
import org.springframework.stereotype.Component

// 경로 변수와 쿼리 파라미터의 시설 종류 코드("cctv")를 SafetySpotType 으로 바꾼다.
// 스프링 기본 변환은 enum 이름("CCTV")만 알아듣는다.
@Component
class StringToSafetySpotTypeConverter : Converter<String, SafetySpotType> {
    override fun convert(source: String): SafetySpotType {
        val type: SafetySpotType? = SafetySpotType.ofCode(source)
        if (type == null) {
            throw UnknownSafetySpotTypeException(source)
        }
        return type
    }
}
