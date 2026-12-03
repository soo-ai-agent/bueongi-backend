package io.soo.bueongi.core.auth.domain.config

import com.fasterxml.jackson.databind.ObjectMapper
import io.soo.bueongi.core.auth.domain.error.ForeignAccessException
import io.soo.bueongi.core.auth.domain.service.KoreaAccessChecker
import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.web.filter.OncePerRequestFilter

class KoreaOnlyFilter(
    private val koreaAccessChecker: KoreaAccessChecker,
    private val objectMapper: ObjectMapper,
) : OncePerRequestFilter() {
    private val log: Logger = LoggerFactory.getLogger(KoreaOnlyFilter::class.java)

    override fun doFilterInternal(request: HttpServletRequest, response: HttpServletResponse, filterChain: FilterChain) {
        if (!koreaAccessChecker.allows(request.remoteAddr)) {
            log.info("해외 접속 차단: path={}, ip={}", request.requestURI, request.remoteAddr)
            writeErrorResponse(request, response, objectMapper, ForeignAccessException())
            return
        }
        filterChain.doFilter(request, response)
    }
}
