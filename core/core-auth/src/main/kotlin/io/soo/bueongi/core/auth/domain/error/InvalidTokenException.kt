package io.soo.bueongi.core.auth.domain.error

import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.common.error.ErrorKind

class InvalidTokenException(
    message: String,
    cause: Throwable? = null,
) : ApiException(
        kind = ErrorKind.NO_LOGIN,
        code = "UNAUTHORIZED",
        title = "Unauthorized",
        detail = "유효하지 않은 인증 토큰입니다.",
        message = message,
    ) {
    init {
        if (cause != null) {
            initCause(cause)
        }
    }
}
