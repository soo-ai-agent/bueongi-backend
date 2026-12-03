package io.soo.bueongi.core.auth.domain.config

import com.fasterxml.jackson.databind.ObjectMapper
import io.soo.bueongi.core.auth.domain.error.AdminRoleRequiredException
import io.soo.bueongi.core.auth.domain.service.JwtTokenVerifier
import io.soo.bueongi.core.auth.domain.service.KoreaAccessChecker
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.core.annotation.Order
import org.springframework.security.config.Customizer
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter

@Configuration
@EnableConfigurationProperties(AuthProperties::class)
class SecurityConfig(
    private val objectMapper: ObjectMapper,
    private val authProperties: AuthProperties,
    private val koreaAccessChecker: KoreaAccessChecker,
) {
    @Bean
    @Order(0)
    fun adminSecurityFilterChain(http: HttpSecurity, verifier: JwtTokenVerifier): SecurityFilterChain {
        blockForeignAccess(http)
        http
            .securityMatcher("/api/admin/**")
            .cors(Customizer.withDefaults())
            .csrf { it.disable() }
            .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.STATELESS) }
            .authorizeHttpRequests { it.anyRequest().hasRole("ADMIN") }
            .addFilterBefore(
                JwtAuthenticationFilter(verifier, objectMapper),
                UsernamePasswordAuthenticationFilter::class.java,
            )
            .exceptionHandling {
                it.accessDeniedHandler { request, response, _ ->
                    writeErrorResponse(request, response, objectMapper, AdminRoleRequiredException())
                }
            }
        return http.build()
    }

    @Bean
    @Order(1)
    fun publicSecurityFilterChain(http: HttpSecurity): SecurityFilterChain {
        blockForeignAccess(http)
        http
            .csrf { it.disable() }
            .authorizeHttpRequests { it.anyRequest().permitAll() }
        return http.build()
    }

    // 인증보다 먼저 막는다. 같은 자리에 넣은 필터는 넣은 순서대로 돌므로 토큰 검사 필터보다 앞에 넣는다.
    private fun blockForeignAccess(http: HttpSecurity) {
        if (!authProperties.koreaOnly) {
            return
        }
        http.addFilterBefore(
            KoreaOnlyFilter(koreaAccessChecker, objectMapper),
            UsernamePasswordAuthenticationFilter::class.java,
        )
    }
}
