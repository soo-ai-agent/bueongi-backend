package io.soo.bueongi.core.common.error

import io.soo.bueongi.core.enums.SafetySpotType

class UnknownSafetySpotTypeException(rejectedType: String) : ApiException(
    kind = ErrorKind.BAD_INPUT,
    code = "UNKNOWN_SAFETY_SPOT_TYPE",
    title = "Unknown SafetySpot Type",
    detail = "알 수 없는 시설 종류입니다. 허용된 종류만 쓸 수 있습니다.",
    fieldErrors =
        listOf(
            ApiFieldError(
                field = "type",
                message = "허용된 시설 종류: $KNOWN_TYPES",
                rejectedValue = rejectedType,
            ),
        ),
    message = "알 수 없는 시설 종류입니다: $rejectedType (허용: $KNOWN_TYPES)",
) {
    private companion object {
        val KNOWN_TYPES: String = SafetySpotType.entries.joinToString(", ") { it.code }
    }
}
