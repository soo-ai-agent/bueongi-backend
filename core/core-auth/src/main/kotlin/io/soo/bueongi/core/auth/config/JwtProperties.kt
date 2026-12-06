package io.soo.bueongi.core.auth.config

import org.springframework.boot.context.properties.ConfigurationProperties

@ConfigurationProperties(prefix = "bueongi.jwt")
class JwtProperties(
    val publicKey: String,
    val privateKey: String,
    val issuer: String,
) {
    init {
        require(issuer.isNotBlank()) { ConfigError.JWT_ISSUER_BLANK.message }
    }
}
