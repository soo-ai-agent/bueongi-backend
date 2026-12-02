package io.soo.bueongi.core.auth.domain.config

import org.springframework.boot.context.properties.ConfigurationProperties

// 개인키가 있어 data class 로 두지 않는다 — data class 의 toString 은 모든 값을 그대로 찍는다.
// 기본값은 application.yml 에만 둔다.
@ConfigurationProperties(prefix = "bueongi.jwt")
class JwtProperties(
    val publicKey: String,
    val privateKey: String,
    val issuer: String,
)
