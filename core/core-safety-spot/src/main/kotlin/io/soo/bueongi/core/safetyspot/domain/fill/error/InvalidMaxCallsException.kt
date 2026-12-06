package io.soo.bueongi.core.safetyspot.domain.fill.error

import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.common.error.ApiFieldError
import io.soo.bueongi.core.common.error.ErrorKind

class InvalidMaxCallsException(
    maxCalls: Int,
    limit: Int,
) : ApiException(
        kind = ErrorKind.BAD_INPUT,
        code = "INVALID_MAX_CALLS",
        title = "Bad Request",
        detail = "한 번에 부를 횟수는 1 이상 $limit 이하여야 합니다.",
        fieldErrors = listOf(ApiFieldError(field = "maxCalls", message = "1 이상 $limit 이하", rejectedValue = maxCalls)),
        message = "외부 API 호출 횟수가 범위를 벗어났습니다: maxCalls=$maxCalls",
    )
