package io.soo.bueongi.core.auth.domain.config

import io.soo.bueongi.core.auth.domain.model.JwtKeyMaterial
import io.soo.bueongi.support.util.parseJwtPrivateKey
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.core.env.Environment
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.interfaces.RSAPrivateKey
import java.security.interfaces.RSAPublicKey

// 토큰을 서명하고 검증할 키를 준비한다. 설정에 키가 있으면 그 키를 쓴다.
// 키가 없으면 local 프로파일에서만 임시 키를 만든다 — 재시작하면 전에 발급한 토큰은 무효가 된다.
@Configuration
@EnableConfigurationProperties(JwtProperties::class)
class JwtKeyConfig {
    @Bean
    fun jwtKeyMaterial(props: JwtProperties, environment: Environment): JwtKeyMaterial {
        if (props.publicKey.isNotBlank() && props.privateKey.isNotBlank()) {
            return JwtKeyMaterial(
                publicKey = parseJwtPublicKey(props.publicKey),
                privateKey = parseJwtPrivateKey(props.privateKey),
                issuer = props.issuer,
            )
        }
        val isLocalProfile: Boolean = environment.activeProfiles.contains("local")
        require(isLocalProfile) { "JWT_PUBLIC_KEY and JWT_PRIVATE_KEY must be provided" }
        val keyPair: KeyPair = newKeyPair()
        return JwtKeyMaterial(
            publicKey = keyPair.public as RSAPublicKey,
            privateKey = keyPair.private as RSAPrivateKey,
            issuer = props.issuer,
        )
    }

    private fun newKeyPair(): KeyPair {
        val generator: KeyPairGenerator = KeyPairGenerator.getInstance("RSA")
        generator.initialize(RSA_KEY_BITS)
        return generator.generateKeyPair()
    }

    private companion object {
        const val RSA_KEY_BITS: Int = 2048
    }
}
