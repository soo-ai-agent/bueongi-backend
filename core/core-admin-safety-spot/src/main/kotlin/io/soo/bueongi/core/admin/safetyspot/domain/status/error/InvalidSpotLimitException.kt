package io.soo.bueongi.core.admin.safetyspot.domain.status.error

import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.common.error.ApiFieldError
import io.soo.bueongi.core.common.error.ErrorKind

class InvalidSpotLimitException(limit: Int) : ApiException(
    kind = ErrorKind.BAD_INPUT,
    code = "INVALID_SPOT_LIMIT",
    title = "Bad Request",
    detail = "표시 개수는 1 이상이어야 합니다.",
    fieldErrors = listOf(ApiFieldError("limit", "1 이상이어야 합니다.", limit)),
    message = "표시 개수 범위 밖: limit=$limit",
)
