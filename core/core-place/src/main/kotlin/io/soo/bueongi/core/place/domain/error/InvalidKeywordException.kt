package io.soo.bueongi.core.place.domain.error

import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.common.error.ApiFieldError
import io.soo.bueongi.core.common.error.ErrorKind

class InvalidKeywordException(
    maxLength: Int,
    actualLength: Int,
) : ApiException(
        kind = ErrorKind.BAD_INPUT,
        code = "INVALID_KEYWORD",
        title = "Invalid Keyword",
        detail = "검색어가 허용된 최대 길이를 초과했습니다.",
        fieldErrors =
            listOf(
                ApiFieldError(
                    field = "keyword",
                    message = "검색어는 최대 ${maxLength}자까지 입력할 수 있습니다.",
                    rejectedValue = actualLength,
                ),
            ),
        message = "검색어가 최대 길이(${maxLength}자)를 초과했습니다. (입력 ${actualLength}자)",
    )
