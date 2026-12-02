package io.soo.bueongi.support.util

import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.interfaces.RSAPrivateKey
import java.security.interfaces.RSAPublicKey
import java.security.spec.InvalidKeySpecException
import java.util.Base64

class RsaKeysTest {
    private val keyPair: KeyPair = newKeyPair()
    private val publicBase64: String = Base64.getEncoder().encodeToString(keyPair.public.encoded)
    private val privateBase64: String = Base64.getEncoder().encodeToString(keyPair.private.encoded)

    @Test
    fun `줄 없는 Base64 공개키와 개인키를 읽는다`() {
        assertThat(parseRsaPublicKey(publicBase64)).isEqualTo(keyPair.public)
        assertThat(parseRsaPrivateKey(privateBase64)).isEqualTo(keyPair.private)
    }

    @Test
    fun `PEM 형식은 머리줄과 줄바꿈을 떼고 읽는다`() {
        val publicPem: String = pemOf("PUBLIC KEY", publicBase64)
        val privatePem: String = pemOf("PRIVATE KEY", privateBase64)

        assertThat(parseRsaPublicKey(publicPem)).isEqualTo(keyPair.public)
        assertThat(parseRsaPrivateKey(privatePem)).isEqualTo(keyPair.private)
    }

    @Test
    fun `Base64 가 아니면 IllegalArgumentException 이다`() {
        assertThatThrownBy { parseRsaPublicKey("not-a-key") }
            .isInstanceOf(IllegalArgumentException::class.java)
    }

    @Test
    fun `공개키 자리에 개인키를 넣으면 InvalidKeySpecException 이다`() {
        assertThatThrownBy { parseRsaPublicKey(privateBase64) }
            .isInstanceOf(InvalidKeySpecException::class.java)
    }

    @Test
    fun `새로 만든 키 쌍은 2048비트이고 공개키와 개인키가 짝이다`() {
        val created: KeyPair = newRsaKeyPair()
        val publicKey = created.public as RSAPublicKey
        val privateKey = created.private as RSAPrivateKey

        assertThat(publicKey.modulus.bitLength()).isEqualTo(2048)
        assertThat(publicKey.modulus).isEqualTo(privateKey.modulus)
    }

    // 64자마다 줄을 바꾼 PEM — openssl 이 내보내는 모양이다.
    private fun pemOf(label: String, base64: String): String {
        val lines: List<String> = base64.chunked(64)
        return "-----BEGIN $label-----\n" + lines.joinToString("\n") + "\n-----END $label-----\n"
    }

    private fun newKeyPair(): KeyPair {
        val generator: KeyPairGenerator = KeyPairGenerator.getInstance("RSA")
        generator.initialize(2048)
        return generator.generateKeyPair()
    }
}
