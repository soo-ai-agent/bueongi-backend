package io.soo.bueongi.core.auth.domain.config

import org.springframework.boot.context.properties.ConfigurationProperties

@ConfigurationProperties(prefix = "bueongi.auth")
class AuthProperties(
    val loginId: String,
    val passwordHash: String,
    val accessTokenSeconds: Long,
    val refreshTokenSeconds: Long,
    val koreaOnly: Boolean,
) {
    init {
        require(loginId.isNotBlank()) { ConfigError.LOGIN_ID_BLANK.message }
        require(BCRYPT_PATTERN.matches(passwordHash)) { ConfigError.PASSWORD_HASH_NOT_BCRYPT.message }
        require(accessTokenSeconds > 0) { ConfigError.ACCESS_TOKEN_SECONDS_NOT_POSITIVE.message }
        require(refreshTokenSeconds > accessTokenSeconds) { ConfigError.REFRESH_TOKEN_SECONDS_TOO_SHORT.message }
    }

    private companion object {
        val BCRYPT_PATTERN: Regex = Regex("^\\$2[aby]\\$(1\\d|2\\d|3[01])\\$[./A-Za-z0-9]{53}$")
    }
}
