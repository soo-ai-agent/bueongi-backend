package io.soo.bueongi.core.common.error

import org.springframework.http.HttpStatus
import org.springframework.http.ProblemDetail

// 실패를 HTTP 응답으로 옮기는 자리는 여기 하나다. ApiControllerAdvice 와, advice 를 타지 않는 필터가 함께 쓴다.
fun ApiException.toProblemDetail(): ProblemDetail =
    ProblemDetail.forStatusAndDetail(kind.toHttpStatus(), detail).apply {
        title = this@toProblemDetail.title
        setProperty("code", code)
        if (fieldErrors.isNotEmpty()) {
            setProperty("errors", fieldErrors)
        }
    }

// else 를 두지 않는다 — 종류를 더하면 컴파일이 여기서 막는다.
private fun ErrorKind.toHttpStatus(): HttpStatus =
    when (this) {
        ErrorKind.BAD_INPUT -> HttpStatus.BAD_REQUEST
        ErrorKind.NO_LOGIN -> HttpStatus.UNAUTHORIZED
        ErrorKind.NOT_ALLOWED -> HttpStatus.FORBIDDEN
        ErrorKind.NOT_FOUND -> HttpStatus.NOT_FOUND
        ErrorKind.CONFLICT -> HttpStatus.CONFLICT
        ErrorKind.NOT_POSSIBLE -> HttpStatus.UNPROCESSABLE_ENTITY
        ErrorKind.OUTSIDE_ERROR -> HttpStatus.BAD_GATEWAY
        ErrorKind.DOWN -> HttpStatus.SERVICE_UNAVAILABLE
        ErrorKind.SERVER_ERROR -> HttpStatus.INTERNAL_SERVER_ERROR
    }
