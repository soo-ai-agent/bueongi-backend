package io.soo.bueongi.core.auth.domain.config

import org.springframework.boot.context.properties.ConfigurationProperties

// 비밀번호 해시가 있어 data class 로 두지 않는다 — data class 의 toString 은 모든 값을 그대로 찍는다.
// 기본값은 application.yml 에만 둔다.
@ConfigurationProperties(prefix = "bueongi.auth")
class AuthProperties(
    val loginId: String,
    val passwordHash: String,
    val accessTokenSeconds: Long,
    val refreshTokenSeconds: Long,
) {
    init {
        require(loginId.isNotBlank()) { "로그인 아이디가 비어 있습니다." }
        require(BCRYPT_PATTERN.matches(passwordHash)) { "비밀번호는 cost 10 이상의 bcrypt 해시여야 합니다." }
        require(accessTokenSeconds > 0) { "접근 토큰 수명은 0보다 커야 합니다." }
        require(refreshTokenSeconds > accessTokenSeconds) { "재발급 토큰 수명은 접근 토큰보다 길어야 합니다." }
    }

    private companion object {
        val BCRYPT_PATTERN: Regex = Regex("^\\$2[aby]\\$(1\\d|2\\d|3[01])\\$[./A-Za-z0-9]{53}$")
    }
}
