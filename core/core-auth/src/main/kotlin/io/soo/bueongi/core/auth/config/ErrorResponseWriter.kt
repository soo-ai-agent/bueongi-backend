package io.soo.bueongi.core.auth.config

import com.fasterxml.jackson.databind.ObjectMapper
import io.soo.bueongi.core.common.error.ApiException
import io.soo.bueongi.core.common.error.toProblemDetail
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.http.MediaType
import org.springframework.http.ProblemDetail
import java.net.URI

// 인증 필터는 컨트롤러보다 먼저 돌아 ApiControllerAdvice 가 예외를 받지 못한다 — 같은 본문을 응답에 직접 쓴다.
internal fun writeErrorResponse(
    request: HttpServletRequest,
    response: HttpServletResponse,
    objectMapper: ObjectMapper,
    exception: ApiException,
) {
    val problem: ProblemDetail = exception.toProblemDetail()
    problem.instance = URI.create(request.requestURI)

    response.status = problem.status
    response.characterEncoding = "UTF-8"
    response.contentType = MediaType.APPLICATION_PROBLEM_JSON_VALUE
    response.writer.use { it.write(objectMapper.writeValueAsString(problem)) }
}
