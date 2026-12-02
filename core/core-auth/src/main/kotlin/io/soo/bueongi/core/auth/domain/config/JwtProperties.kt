package io.soo.bueongi.core.auth.domain.config

import org.springframework.boot.context.properties.ConfigurationProperties

// application.yml 의 bueongi.jwt.* 값을 담는다.
@ConfigurationProperties(prefix = "bueongi.jwt")
class JwtProperties(
    val publicKey: String,
    val privateKey: String,
    val issuer: String,
) {
    init {
        require(issuer.isNotBlank()) { "JWT_ISSUER 가 비어 있습니다." }
    }
}
