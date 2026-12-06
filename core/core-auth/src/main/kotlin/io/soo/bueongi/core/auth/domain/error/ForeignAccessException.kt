package io.soo.bueongi.core.auth.domain.error

import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.common.error.ErrorKind

class ForeignAccessException : ApiException(
    kind = ErrorKind.NOT_ALLOWED,
    code = "FOREIGN_ACCESS_BLOCKED",
    title = "Forbidden",
    detail = "한국 밖에서는 이용할 수 없습니다.",
    message = "access from outside Korea",
)
