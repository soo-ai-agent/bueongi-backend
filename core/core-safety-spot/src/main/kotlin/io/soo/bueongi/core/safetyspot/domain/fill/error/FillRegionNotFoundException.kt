package io.soo.bueongi.core.safetyspot.domain.fill.error

import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.common.error.ErrorKind

class FillRegionNotFoundException(
    scope: String,
) : ApiException(
        kind = ErrorKind.NOT_FOUND,
        code = "FILL_REGION_NOT_FOUND",
        title = "Fill Region Not Found",
        detail = "그 자치단체의 위치를 찾지 못했습니다. 자치단체 코드를 확인해 주세요.",
        message = "자치단체의 CCTV 가 없어 수집 범위를 잡지 못했습니다: scope=$scope",
    )
