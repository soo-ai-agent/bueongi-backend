package io.soo.bueongi.core.auth

import ch.qos.logback.classic.spi.ILoggingEvent
import ch.qos.logback.core.read.ListAppender
import com.fasterxml.jackson.databind.ObjectMapper
import io.soo.bueongi.core.auth.domain.config.JwtAuthenticationFilter
import io.soo.bueongi.core.auth.domain.model.JwtKeyMaterial
import io.soo.bueongi.core.auth.domain.service.JwtTokenVerifier
import jakarta.servlet.FilterChain
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.mockito.kotlin.mock
import org.mockito.kotlin.verifyNoInteractions
import org.slf4j.LoggerFactory
import org.springframework.mock.web.MockHttpServletRequest
import org.springframework.mock.web.MockHttpServletResponse
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.interfaces.RSAPrivateKey
import java.security.interfaces.RSAPublicKey
import ch.qos.logback.classic.Logger as LogbackLogger

class JwtAuthenticationFilterTest {
    private val keyPair: KeyPair = KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair()
    private val keys =
        JwtKeyMaterial(
            publicKey = keyPair.public as RSAPublicKey,
            privateKey = keyPair.private as RSAPrivateKey,
            issuer = "bueongi",
        )
    private val filter = JwtAuthenticationFilter(JwtTokenVerifier(keys), ObjectMapper())

    @Test
    fun `읽을 수 없는 토큰은 401 로 끝내고 거부한 이유를 로그에 남긴다 - 토큰 값은 남기지 않는다`() {
        val appender = captureLogs()
        val request = MockHttpServletRequest("GET", "/api/admin/me")
        request.addHeader("Authorization", "Bearer not-a-real-token")
        val response = MockHttpServletResponse()
        val chain: FilterChain = mock()

        filter.doFilter(request, response, chain)

        val line: String = appender.list.single().formattedMessage
        assertThat(response.status).isEqualTo(401)
        assertThat(line).contains("path=/api/admin/me").contains("reason=")
        assertThat(line).doesNotContain("not-a-real-token")
        verifyNoInteractions(chain)
    }

    private fun captureLogs(): ListAppender<ILoggingEvent> {
        val logger: LogbackLogger = LoggerFactory.getLogger(JwtAuthenticationFilter::class.java) as LogbackLogger
        val appender: ListAppender<ILoggingEvent> = ListAppender<ILoggingEvent>()
        appender.start()
        logger.addAppender(appender)
        return appender
    }
}
