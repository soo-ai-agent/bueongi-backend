package io.soo.bueongi.core.auth.domain.config

import io.soo.bueongi.core.auth.domain.model.JwtKeyMaterial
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
import java.security.KeyPairGenerator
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
        require(hasPublicKey == hasPrivateKey) { "JWT_PUBLIC_KEY 와 JWT_PRIVATE_KEY 는 둘 다 넣거나 둘 다 비워야 합니다." }
        if (hasPublicKey) {
            return readKeys(props)
        }

        val isLocalProfile: Boolean = environment.activeProfiles.contains("local")
        require(isLocalProfile) { "JWT_PUBLIC_KEY 와 JWT_PRIVATE_KEY 가 필요합니다. 키 없이 뜨는 것은 local 프로파일뿐입니다." }
        log.warn("JWT 키가 없어 임시 키를 만들었습니다. 재시작하면 키가 바뀌어 전에 발급한 토큰은 무효가 됩니다.")
        val keyPair: KeyPair = newKeyPair()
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
        require(publicKey.modulus == privateKey.modulus) { "JWT_PUBLIC_KEY 와 JWT_PRIVATE_KEY 가 같은 쌍이 아닙니다." }
        return JwtKeyMaterial(publicKey = publicKey, privateKey = privateKey, issuer = props.issuer)
    }

    // 키 값은 오류 문구에 넣지 않는다. Base64 가 아니면 IllegalArgumentException, 키 형식이 아니면 GeneralSecurityException 이다.
    private fun readPublicKey(value: String): RSAPublicKey {
        try {
            return parseRsaPublicKey(value)
        } catch (e: IllegalArgumentException) {
            throw IllegalArgumentException(UNREADABLE_PUBLIC_KEY, e)
        } catch (e: GeneralSecurityException) {
            throw IllegalArgumentException(UNREADABLE_PUBLIC_KEY, e)
        }
    }

    private fun readPrivateKey(value: String): RSAPrivateKey {
        try {
            return parseRsaPrivateKey(value)
        } catch (e: IllegalArgumentException) {
            throw IllegalArgumentException(UNREADABLE_PRIVATE_KEY, e)
        } catch (e: GeneralSecurityException) {
            throw IllegalArgumentException(UNREADABLE_PRIVATE_KEY, e)
        }
    }

    private fun newKeyPair(): KeyPair {
        val generator: KeyPairGenerator = KeyPairGenerator.getInstance("RSA")
        generator.initialize(RSA_KEY_BITS)
        return generator.generateKeyPair()
    }

    private companion object {
        const val RSA_KEY_BITS: Int = 2048
        const val UNREADABLE_PUBLIC_KEY: String = "JWT_PUBLIC_KEY 를 읽을 수 없습니다. RSA 공개키(X.509)의 Base64 또는 PEM 이어야 합니다."
        const val UNREADABLE_PRIVATE_KEY: String = "JWT_PRIVATE_KEY 를 읽을 수 없습니다. RSA 개인키(PKCS#8)의 Base64 또는 PEM 이어야 합니다."
    }
}
