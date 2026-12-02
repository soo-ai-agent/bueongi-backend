package io.soo.bueongi.core.auth.domain.config

enum class ConfigError(
    val message: String,
) {
    LOGIN_ID_BLANK("로그인 아이디가 비어 있습니다."),
    PASSWORD_HASH_NOT_BCRYPT("비밀번호는 cost 10 이상의 bcrypt 해시여야 합니다."),
    ACCESS_TOKEN_SECONDS_NOT_POSITIVE("접근 토큰 수명은 0보다 커야 합니다."),
    REFRESH_TOKEN_SECONDS_TOO_SHORT("재발급 토큰 수명은 접근 토큰보다 길어야 합니다."),
    JWT_ISSUER_BLANK("JWT_ISSUER 가 비어 있습니다."),
    JWT_KEYS_NOT_BOTH("JWT_PUBLIC_KEY 와 JWT_PRIVATE_KEY 는 둘 다 넣거나 둘 다 비워야 합니다."),
    JWT_KEYS_MISSING("JWT_PUBLIC_KEY 와 JWT_PRIVATE_KEY 가 필요합니다. 키 없이 뜨는 것은 local 프로파일뿐입니다."),
    JWT_KEYS_NOT_A_PAIR("JWT_PUBLIC_KEY 와 JWT_PRIVATE_KEY 가 같은 쌍이 아닙니다."),
    JWT_PUBLIC_KEY_UNREADABLE("JWT_PUBLIC_KEY 를 읽을 수 없습니다. RSA 공개키(X.509)의 Base64 또는 PEM 이어야 합니다."),
    JWT_PRIVATE_KEY_UNREADABLE("JWT_PRIVATE_KEY 를 읽을 수 없습니다. RSA 개인키(PKCS#8)의 Base64 또는 PEM 이어야 합니다."),
}
