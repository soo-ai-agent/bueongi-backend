package io.soo.bueongi.core.safetyspot.domain.fill.error

import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.enums.SafetySpotType
import org.springframework.http.HttpStatus

class UnsupportedFillException(
    type: SafetySpotType,
    scope: String,
) : ApiException(
        status = HttpStatus.BAD_REQUEST,
        code = "FILL_NOT_SUPPORTED",
        title = "Fill Not Supported",
        detail = "이 종류·범위는 외부 API 로 받을 수 없습니다. 가로등·치안시설은 전국만, 보안등·아동안전지킴이집은 전국 또는 자치단체로 받습니다.",
        message = "외부 API 수집을 지원하지 않는 종류·범위입니다: type=${type.cdnType}, scope=$scope",
    )
