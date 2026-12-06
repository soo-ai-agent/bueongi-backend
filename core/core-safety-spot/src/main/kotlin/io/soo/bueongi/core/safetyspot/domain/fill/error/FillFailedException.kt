package io.soo.bueongi.core.safetyspot.domain.fill.error

import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.common.error.ErrorKind
import io.soo.bueongi.core.enums.SafetySpotType

class FillFailedException(
    type: SafetySpotType,
    scope: String,
) : ApiException(
        kind = ErrorKind.OUTSIDE_ERROR,
        code = "FILL_FAILED",
        title = "Fill Failed",
        detail = "외부 API 에서 받지 못했습니다. 이미 저장된 데이터는 그대로입니다. 잠시 뒤 다시 실행해 주세요.",
        message = "${type.label} 외부 API 수집 실패: scope=$scope",
    )
