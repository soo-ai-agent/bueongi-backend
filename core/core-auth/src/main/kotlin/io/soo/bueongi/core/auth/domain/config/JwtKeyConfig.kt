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

// local 프로파일의 임시 키는 재시작하면 바뀌어, 전에 발급한 토큰이 무효가 된다.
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
