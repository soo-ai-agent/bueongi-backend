package io.soo.bueongi.core.safetyspot.domain.fill.error

import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.enums.SafetySpotType
import org.springframework.http.HttpStatus

class FillSourceDisabledException(
    type: SafetySpotType,
) : ApiException(
        status = HttpStatus.SERVICE_UNAVAILABLE,
        code = "FILL_SOURCE_DISABLED",
        title = "Fill Source Disabled",
        detail = "외부 API 인증키가 서버에 설정되지 않아 받을 수 없습니다.",
        message = "${type.label} 외부 API 인증키 미설정",
    )
