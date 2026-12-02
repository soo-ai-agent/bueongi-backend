package io.soo.bueongi.support.util

import java.security.KeyFactory
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.interfaces.RSAPrivateKey
import java.security.interfaces.RSAPublicKey
import java.security.spec.PKCS8EncodedKeySpec
import java.security.spec.X509EncodedKeySpec
import java.util.Base64

// RSA 키를 글자에서 읽거나 새로 만든다. PEM(-----BEGIN ... ----- 줄이 있는 형식)과 줄 없는 Base64 를 모두 받는다.
// Base64 가 아니면 IllegalArgumentException, 키 형식이 아니면 InvalidKeySpecException 이 난다.

// X.509 형식의 공개키.
fun parseRsaPublicKey(value: String): RSAPublicKey {
    val keyBytes: ByteArray = decodeKeyBytes(value, "PUBLIC KEY")
    val keySpec = X509EncodedKeySpec(keyBytes)
    return KeyFactory.getInstance("RSA").generatePublic(keySpec) as RSAPublicKey
}

// PKCS#8 형식의 개인키.
fun parseRsaPrivateKey(value: String): RSAPrivateKey {
    val keyBytes: ByteArray = decodeKeyBytes(value, "PRIVATE KEY")
    val keySpec = PKCS8EncodedKeySpec(keyBytes)
    return KeyFactory.getInstance("RSA").generatePrivate(keySpec) as RSAPrivateKey
}

fun newRsaKeyPair(): KeyPair {
    val generator: KeyPairGenerator = KeyPairGenerator.getInstance("RSA")
    generator.initialize(RSA_KEY_BITS)
    return generator.generateKeyPair()
}

private fun decodeKeyBytes(value: String, pemLabel: String): ByteArray {
    val base64: String =
        value
            .replace("-----BEGIN $pemLabel-----", "")
            .replace("-----END $pemLabel-----", "")
            .replace(WHITESPACE, "")
    return Base64.getDecoder().decode(base64)
}

private const val RSA_KEY_BITS: Int = 2048
private val WHITESPACE: Regex = Regex("\\s")
