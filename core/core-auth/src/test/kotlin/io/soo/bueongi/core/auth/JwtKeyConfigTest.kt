package io.soo.bueongi.core.auth

import io.soo.bueongi.core.auth.domain.config.JwtKeyConfig
import io.soo.bueongi.core.auth.domain.config.JwtProperties
import io.soo.bueongi.core.auth.domain.model.JwtKeyMaterial
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.springframework.mock.env.MockEnvironment
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.util.Base64

class JwtKeyConfigTest {
    private val config = JwtKeyConfig()
    private val keyPair: KeyPair = newKeyPair()
    private val otherKeyPair: KeyPair = newKeyPair()
    private val production = MockEnvironment()
    private val local = MockEnvironment().also { it.setActiveProfiles("local") }

    @Test
    fun `같은 쌍의 키를 넣으면 그 키를 쓴다`() {
        val keys: JwtKeyMaterial = config.jwtKeyMaterial(properties(publicKeyOf(keyPair), privateKeyOf(keyPair)), production)

        assertThat(keys.publicKey).isEqualTo(keyPair.public)
        assertThat(keys.privateKey).isEqualTo(keyPair.private)
    }

    @Test
    fun `공개키와 개인키가 다른 쌍이면 뜨지 않는다`() {
        assertThatThrownBy { config.jwtKeyMaterial(properties(publicKeyOf(keyPair), privateKeyOf(otherKeyPair)), production) }
            .isInstanceOf(IllegalArgumentException::class.java)
            .hasMessageContaining("같은 쌍이 아닙니다")
    }

    @Test
    fun `키를 하나만 넣으면 local 에서도 뜨지 않는다`() {
        assertThatThrownBy { config.jwtKeyMaterial(properties(publicKeyOf(keyPair), ""), local) }
            .isInstanceOf(IllegalArgumentException::class.java)
            .hasMessageContaining("둘 다")
    }

    @Test
    fun `읽을 수 없는 키는 어느 환경변수인지 알려 주고 키 값은 문구에 넣지 않는다`() {
        assertThatThrownBy { config.jwtKeyMaterial(properties("not-a-key", privateKeyOf(keyPair)), production) }
            .isInstanceOf(IllegalArgumentException::class.java)
            .hasMessageContaining("JWT_PUBLIC_KEY")
            .hasMessageNotContaining("not-a-key")
    }

    @Test
    fun `키가 없으면 local 프로파일에서만 임시 키로 뜬다`() {
        val keys: JwtKeyMaterial = config.jwtKeyMaterial(properties("", ""), local)

        assertThat(keys.publicKey.modulus).isEqualTo(keys.privateKey.modulus)
        assertThatThrownBy { config.jwtKeyMaterial(properties("", ""), production) }
            .isInstanceOf(IllegalArgumentException::class.java)
    }

    @Test
    fun `발급자가 비어 있으면 설정으로 받지 않는다`() {
        assertThatThrownBy { JwtProperties(publicKey = "", privateKey = "", issuer = " ") }
            .isInstanceOf(IllegalArgumentException::class.java)
            .hasMessageContaining("JWT_ISSUER")
    }

    private fun properties(publicKey: String, privateKey: String): JwtProperties {
        return JwtProperties(publicKey = publicKey, privateKey = privateKey, issuer = "bueongi")
    }

    private fun publicKeyOf(pair: KeyPair): String {
        return Base64.getEncoder().encodeToString(pair.public.encoded)
    }

    private fun privateKeyOf(pair: KeyPair): String {
        return Base64.getEncoder().encodeToString(pair.private.encoded)
    }

    private fun newKeyPair(): KeyPair {
        val generator: KeyPairGenerator = KeyPairGenerator.getInstance("RSA")
        generator.initialize(2048)
        return generator.generateKeyPair()
    }
}
