package io.soo.bueongi.core.auth.domain.error

import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.common.error.ErrorKind

class AdminRoleRequiredException : ApiException(
    kind = ErrorKind.NOT_ALLOWED,
    code = "FORBIDDEN",
    title = "Forbidden",
    detail = "관리자 권한이 필요합니다.",
    message = "admin role required",
)
