package io.soo.bueongi.core.auth.domain.config

import com.fasterxml.jackson.databind.ObjectMapper
import io.soo.bueongi.core.auth.domain.error.AdminRoleRequiredException
import io.soo.bueongi.core.auth.domain.error.MissingTokenException
import io.soo.bueongi.core.auth.domain.service.JwtTokenVerifier
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.core.annotation.Order
import org.springframework.security.config.Customizer
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.web.AuthenticationEntryPoint
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.access.AccessDeniedHandler
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter

// 필터체인 2개 — @Order(1) 전 경로 permitAll 체인이 없으면 spring-security 기본 필터체인이 전체 앱을 잠근다.
@Configuration
@EnableConfigurationProperties(AuthProperties::class)
class SecurityConfig(
    private val objectMapper: ObjectMapper,
) {
    @Bean
    @Order(0)
    fun adminSecurityFilterChain(http: HttpSecurity, verifier: JwtTokenVerifier): SecurityFilterChain {
        http
            .securityMatcher("/api/admin/**")
            // 브라우저의 CORS 사전 요청(OPTIONS)은 토큰 없이 온다. 토큰 검사보다 먼저 WebCorsConfig 의 규칙으로 답하게 한다.
            .cors(Customizer.withDefaults())
            .csrf { it.disable() }
            .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.STATELESS) }
            .authorizeHttpRequests { it.anyRequest().hasRole("ADMIN") }
            .addFilterBefore(
                JwtAuthenticationFilter(verifier, objectMapper),
                UsernamePasswordAuthenticationFilter::class.java,
            )
            .exceptionHandling {
                it.authenticationEntryPoint(unauthorizedEntryPoint())
                it.accessDeniedHandler(forbiddenHandler())
            }
        return http.build()
    }

    @Bean
    @Order(1)
    fun publicSecurityFilterChain(http: HttpSecurity): SecurityFilterChain {
        http
            .csrf { it.disable() }
            .authorizeHttpRequests { it.anyRequest().permitAll() }
        return http.build()
    }

    private fun unauthorizedEntryPoint() =
        AuthenticationEntryPoint { _, response, _ ->
            writeAuthProblem(response, objectMapper, MissingTokenException())
        }

    private fun forbiddenHandler() =
        AccessDeniedHandler { _, response, _ ->
            writeAuthProblem(response, objectMapper, AdminRoleRequiredException())
        }
}
