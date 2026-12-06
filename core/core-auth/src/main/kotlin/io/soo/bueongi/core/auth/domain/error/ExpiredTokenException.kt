package io.soo.bueongi.core.auth.domain.error

import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.common.error.ErrorKind

class ExpiredTokenException(
    cause: Throwable,
) : ApiException(
        kind = ErrorKind.NO_LOGIN,
        code = "UNAUTHORIZED",
        title = "Unauthorized",
        detail = "인증 토큰이 만료되었습니다.",
        message = "access token expired",
    ) {
    init {
        initCause(cause)
    }
}
