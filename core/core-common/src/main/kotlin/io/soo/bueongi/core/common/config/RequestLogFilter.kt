package io.soo.bueongi.core.common.config

import io.soo.bueongi.support.logging.beginTrace
import io.soo.bueongi.support.logging.endTrace
import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.web.filter.OncePerRequestFilter

class RequestLogFilter : OncePerRequestFilter() {
    private val log: Logger = LoggerFactory.getLogger(RequestLogFilter::class.java)

    override fun shouldNotFilter(request: HttpServletRequest): Boolean {
        return isUnderAny(request.requestURI, EXCLUDED_PREFIXES)
    }

    override fun doFilterInternal(request: HttpServletRequest, response: HttpServletResponse, filterChain: FilterChain) {
        val startedAt: Long = System.currentTimeMillis()
        val path: String = normalizeRequestPath(request.requestURI)
        beginTrace("${request.method} $path")
        try {
            filterChain.doFilter(request, response)
        } finally {
            val durationMs: Long = System.currentTimeMillis() - startedAt
            write(lineOf(request, response, path, durationMs))
            endTrace()
        }
    }

    private fun lineOf(request: HttpServletRequest, response: HttpServletResponse, path: String, durationMs: Long): RequestLogLine {
        return RequestLogLine(
            method = request.method,
            path = path,
            status = response.status,
            durationMs = durationMs,
            clientId = clientIdOf(request),
            apiGroup = apiGroupOf(path),
        )
    }

    private fun clientIdOf(request: HttpServletRequest): String? {
        val clientId: String? = request.getHeader(CLIENT_ID_HEADER)
        if (clientId.isNullOrBlank()) {
            return null
        }
        return clientId
    }

    private fun apiGroupOf(path: String): ApiGroup {
        if (isUnderAny(path, ADMIN_PREFIXES)) {
            return ApiGroup.ADMIN
        }
        return ApiGroup.USER
    }

    private fun isUnderAny(path: String, prefixes: List<String>): Boolean {
        for (prefix in prefixes) {
            if (path == prefix || path.startsWith("$prefix/")) {
                return true
            }
        }
        return false
    }

    private fun write(line: RequestLogLine) {
        if (line.isError()) {
            log.warn(line.format())
            return
        }
        log.info(line.format())
    }

    private companion object {
        const val CLIENT_ID_HEADER: String = "X-Client-Id"
        val ADMIN_PREFIXES: List<String> = listOf("/api/admin", "/api/v1/auth")
        val EXCLUDED_PREFIXES: List<String> = listOf("/healthz")
    }
}
