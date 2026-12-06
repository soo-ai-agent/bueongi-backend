package io.soo.bueongi.core.common.error

abstract class ApiException(
    val kind: ErrorKind,
    val code: String,
    val title: String,
    val detail: String,
    val fieldErrors: List<ApiFieldError> = emptyList(),
    message: String,
) : RuntimeException(message)
