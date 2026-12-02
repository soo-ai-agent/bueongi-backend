package io.soo.bueongi.core.auth.domain.config

import io.soo.bueongi.core.auth.domain.model.JwtKeyMaterial
import io.soo.bueongi.support.util.newRsaKeyPair
import io.soo.bueongi.support.util.parseRsaPrivateKey
import io.soo.bueongi.support.util.parseRsaPublicKey
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.core.env.Environment
import java.security.GeneralSecurityException
import java.security.KeyPair
import java.security.interfaces.RSAPrivateKey
import java.security.interfaces.RSAPublicKey

@Configuration
@EnableConfigurationProperties(JwtProperties::class)
class JwtKeyConfig {
    private val log: Logger = LoggerFactory.getLogger(JwtKeyConfig::class.java)

    @Bean
    fun jwtKeyMaterial(props: JwtProperties, environment: Environment): JwtKeyMaterial {
        val hasPublicKey: Boolean = props.publicKey.isNotBlank()
        val hasPrivateKey: Boolean = props.privateKey.isNotBlank()
        require(hasPublicKey == hasPrivateKey) { ConfigError.JWT_KEYS_NOT_BOTH.message }
        if (hasPublicKey) {
            return readKeys(props)
        }

        val isLocalProfile: Boolean = environment.activeProfiles.contains("local")
        require(isLocalProfile) { ConfigError.JWT_KEYS_MISSING.message }
        log.warn("JWT 키가 없어 임시 키를 만들었습니다. 재시작하면 키가 바뀌어 전에 발급한 토큰은 무효가 됩니다.")
        val keyPair: KeyPair = newRsaKeyPair()
        return JwtKeyMaterial(
            publicKey = keyPair.public as RSAPublicKey,
            privateKey = keyPair.private as RSAPrivateKey,
            issuer = props.issuer,
        )
    }

    private fun readKeys(props: JwtProperties): JwtKeyMaterial {
        val publicKey: RSAPublicKey = readPublicKey(props.publicKey)
        val privateKey: RSAPrivateKey = readPrivateKey(props.privateKey)
        // 짝이 다르면 로그인은 되는데 발급한 토큰이 전부 검증에 실패한다. 뜨기 전에 막는다.
        require(publicKey.modulus == privateKey.modulus) { ConfigError.JWT_KEYS_NOT_A_PAIR.message }
        return JwtKeyMaterial(publicKey = publicKey, privateKey = privateKey, issuer = props.issuer)
    }

    // 키 값은 오류 문구에 넣지 않는다. Base64 가 아니면 IllegalArgumentException, 키 형식이 아니면 GeneralSecurityException 이다.
    private fun readPublicKey(value: String): RSAPublicKey {
        try {
            return parseRsaPublicKey(value)
        } catch (e: IllegalArgumentException) {
            throw IllegalArgumentException(ConfigError.JWT_PUBLIC_KEY_UNREADABLE.message, e)
        } catch (e: GeneralSecurityException) {
            throw IllegalArgumentException(ConfigError.JWT_PUBLIC_KEY_UNREADABLE.message, e)
        }
    }

    private fun readPrivateKey(value: String): RSAPrivateKey {
        try {
            return parseRsaPrivateKey(value)
        } catch (e: IllegalArgumentException) {
            throw IllegalArgumentException(ConfigError.JWT_PRIVATE_KEY_UNREADABLE.message, e)
        } catch (e: GeneralSecurityException) {
            throw IllegalArgumentException(ConfigError.JWT_PRIVATE_KEY_UNREADABLE.message, e)
        }
    }
}
