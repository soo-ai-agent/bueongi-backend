package io.soo.bueongi.core.auth.domain.config

import com.fasterxml.jackson.databind.ObjectMapper
import io.soo.bueongi.core.auth.domain.error.ExpiredTokenException
import io.soo.bueongi.core.auth.domain.error.InvalidTokenException
import io.soo.bueongi.core.auth.domain.error.MissingTokenException
import io.soo.bueongi.core.auth.domain.model.VerifiedToken
import io.soo.bueongi.core.auth.domain.service.JwtTokenVerifier
import io.soo.bueongi.core.common.error.ApiException
import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.core.context.SecurityContext
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.web.filter.OncePerRequestFilter

class JwtAuthenticationFilter(
    private val verifier: JwtTokenVerifier,
    private val objectMapper: ObjectMapper,
) : OncePerRequestFilter() {
    private val log: Logger = LoggerFactory.getLogger(JwtAuthenticationFilter::class.java)

    override fun doFilterInternal(request: HttpServletRequest, response: HttpServletResponse, filterChain: FilterChain) {
        val header: String? = request.getHeader("Authorization")
        if (header == null || !header.startsWith(BEARER_PREFIX, ignoreCase = true)) {
            writeErrorResponse(request, response, objectMapper, MissingTokenException())
            return
        }

        val verified: VerifiedToken =
            try {
                verifier.verify(header.substring(BEARER_PREFIX.length).trim())
            } catch (e: ExpiredTokenException) {
                rejectToken(request, response, e)
                return
            } catch (e: InvalidTokenException) {
                rejectToken(request, response, e)
                return
            }

        val authorities: List<SimpleGrantedAuthority> = verified.roles.map { SimpleGrantedAuthority(it) }
        val context: SecurityContext = SecurityContextHolder.createEmptyContext()
        context.authentication = UsernamePasswordAuthenticationToken(verified.userId, null, authorities)
        SecurityContextHolder.setContext(context)

        filterChain.doFilter(request, response)
    }

    // 응답에는 공개용 문구만 나가므로, 왜 거부했는지는 로그에 남긴다. 토큰 값은 남기지 않는다.
    private fun rejectToken(request: HttpServletRequest, response: HttpServletResponse, exception: ApiException) {
        var causeName: String = "없음"
        val cause: Throwable? = exception.cause
        if (cause != null) {
            causeName = cause.javaClass.simpleName
        }
        log.info("토큰 거부: path={}, reason={}, cause={}", request.requestURI, exception.message, causeName)
        writeErrorResponse(request, response, objectMapper, exception)
    }

    private companion object {
        // 인증 방식 이름은 대소문자를 가리지 않는다(RFC 6750).
        const val BEARER_PREFIX: String = "Bearer "
    }
}
