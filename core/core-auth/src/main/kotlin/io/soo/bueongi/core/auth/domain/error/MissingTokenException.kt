package io.soo.bueongi.core.auth.domain.error

import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.common.error.ErrorKind

class MissingTokenException : ApiException(
    kind = ErrorKind.NO_LOGIN,
    code = "UNAUTHORIZED",
    title = "Unauthorized",
    detail = "인증 토큰이 필요합니다.",
    message = "access token missing",
)
