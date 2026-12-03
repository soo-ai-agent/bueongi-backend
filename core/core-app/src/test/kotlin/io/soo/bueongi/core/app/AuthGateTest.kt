package io.soo.bueongi.core.app

import io.jsonwebtoken.Jwts
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Tag
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.web.client.TestRestTemplate
import org.springframework.boot.test.web.server.LocalServerPort
import org.springframework.http.HttpEntity
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpMethod
import org.springframework.http.HttpStatus
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import java.security.KeyPairGenerator
import java.util.Base64
import java.util.Date

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Tag("context")
class AuthGateTest(
    @param:Autowired private val restTemplate: TestRestTemplate,
    @param:LocalServerPort private val port: Int,
) {
    private fun url(path: String) = "http://localhost:$port$path"

    private fun get(path: String, token: String? = null): org.springframework.http.ResponseEntity<String> {
        val headers = HttpHeaders()
        if (token != null) {
            headers.setBearerAuth(token)
        }
        return restTemplate.exchange(url(path), HttpMethod.GET, HttpEntity<Void>(headers), String::class.java)
    }

    private fun getFrom(forwardedFor: String, path: String): org.springframework.http.ResponseEntity<String> {
        val headers = HttpHeaders()
        headers.set("X-Forwarded-For", forwardedFor)
        return restTemplate.exchange(url(path), HttpMethod.GET, HttpEntity<Void>(headers), String::class.java)
    }

    @Test
    fun `토큰 없이 admin 접근하면 401`() {
        val response = get("/api/admin/me")

        assertThat(response.statusCode).isEqualTo(HttpStatus.UNAUTHORIZED)
        assertThat(response.body).contains("\"code\":\"UNAUTHORIZED\"")
    }

    @Test
    fun `ROLE_USER 토큰으로 admin 접근하면 403`() {
        val response = get("/api/admin/me", token(roles = listOf("ROLE_USER")))

        assertThat(response.statusCode).isEqualTo(HttpStatus.FORBIDDEN)
        assertThat(response.body).contains("\"code\":\"FORBIDDEN\"")
    }

    @Test
    fun `ROLE_ADMIN 토큰으로 admin 접근하면 200 과 principal`() {
        val response = get("/api/admin/me", token(roles = listOf("ROLE_ADMIN")))

        assertThat(response.statusCode).isEqualTo(HttpStatus.OK)
        assertThat(response.body).isEqualTo("{\"userId\":1}")
    }

    @Test
    fun `다른 계정(sub)의 ROLE_ADMIN 토큰으로 admin 접근하면 401`() {
        val response = get("/api/admin/me", token(subject = "7", roles = listOf("ROLE_ADMIN")))

        assertThat(response.statusCode).isEqualTo(HttpStatus.UNAUTHORIZED)
        assertThat(response.body).contains("\"code\":\"UNAUTHORIZED\"")
    }

    @Test
    fun `인증 오류 응답에도 다른 오류처럼 요청 경로(instance)가 들어간다`() {
        val unauthorized = get("/api/admin/me")
        val forbidden = get("/api/admin/me", token(roles = listOf("ROLE_USER")))

        assertThat(unauthorized.body).contains("\"instance\":\"/api/admin/me\"")
        assertThat(forbidden.body).contains("\"instance\":\"/api/admin/me\"")
    }

    @Test
    fun `해외 IP 에서 온 요청은 공개 경로도 403 으로 막는다`() {
        val response = getFrom("8.8.8.8", "/api/health")

        assertThat(response.statusCode).isEqualTo(HttpStatus.FORBIDDEN)
        assertThat(response.body).contains("\"code\":\"FOREIGN_ACCESS_BLOCKED\"")
    }

    @Test
    fun `해외 IP 도 app-info 는 받고 접속 국가가 한국이 아니라고 나온다`() {
        val response = getFrom("8.8.8.8", "/api/app-info")

        assertThat(response.statusCode).isEqualTo(HttpStatus.OK)
        assertThat(response.body).contains("\"ipCountryCode\":\"ZZ\"")
    }

    @Test
    fun `X-Forwarded-For 앞쪽에 한국 IP 를 꾸며 넣어도 프록시가 붙인 실제 접속 IP 로 판단한다`() {
        val response = getFrom("211.234.0.1, 8.8.8.8", "/api/health")

        assertThat(response.statusCode).isEqualTo(HttpStatus.FORBIDDEN)
    }

    @Test
    fun `해외 IP 는 토큰 검사보다 먼저 막힌다`() {
        val response = getFrom("8.8.8.8", "/api/admin/me")

        assertThat(response.body).contains("\"code\":\"FOREIGN_ACCESS_BLOCKED\"")
    }

    @Test
    fun `public health 는 토큰 없이 200 유지된다`() {
        val response = get("/api/health")

        assertThat(response.statusCode).isEqualTo(HttpStatus.OK)
        assertThat(response.body).contains("\"status\":\"UP\"")
    }

    @Test
    fun `공개 응답에도 보안 헤더가 붙는다`() {
        val response = get("/api/health")

        assertThat(response.headers.getFirst("X-Frame-Options")).isEqualTo("DENY")
        assertThat(response.headers.getFirst("X-Content-Type-Options")).isEqualTo("nosniff")
        assertThat(response.headers.getFirst("Cache-Control")).contains("no-store")
    }

    companion object {
        private val keyPair = KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair()

        @JvmStatic
        @DynamicPropertySource
        fun jwtKey(registry: DynamicPropertyRegistry) {
            registry.add("bueongi.jwt.public-key") { Base64.getEncoder().encodeToString(keyPair.public.encoded) }
            registry.add("bueongi.jwt.private-key") { Base64.getEncoder().encodeToString(keyPair.private.encoded) }
            registry.add("bueongi.auth.login-id") { "admin" }
            registry.add("bueongi.auth.password-hash") {
                "\$2y\$10\$COO/27/JNmvhln4FMxHDveBYG3xOHtG8Bh/uP2LUEUAgt9X.8r06e"
            }
        }

        private fun token(subject: String = "1", roles: List<String>): String =
            Jwts.builder()
                .issuer("bueongi")
                .subject(subject)
                .claim("roles", roles)
                .claim("tokenKind", "ACCESS")
                .issuedAt(Date())
                .expiration(Date(System.currentTimeMillis() + 60_000))
                .signWith(keyPair.private, Jwts.SIG.RS256)
                .compact()
    }
}
