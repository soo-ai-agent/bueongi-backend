package io.soo.bueongi.core.auth.domain.model

import java.net.InetAddress

class IpRange private constructor(
    private val networkBytes: ByteArray,
    private val prefixBits: Int,
) {
    fun contains(address: InetAddress): Boolean {
        val bytes: ByteArray = address.address
        if (bytes.size != networkBytes.size) {
            return false
        }
        val wholeBytes: Int = prefixBits / BITS_PER_BYTE
        for (index in 0 until wholeBytes) {
            if (bytes[index] != networkBytes[index]) {
                return false
            }
        }
        val leftBits: Int = prefixBits % BITS_PER_BYTE
        if (leftBits == 0) {
            return true
        }
        val mask: Int = (0xFF shl (BITS_PER_BYTE - leftBits)) and 0xFF
        return (bytes[wholeBytes].toInt() and mask) == (networkBytes[wholeBytes].toInt() and mask)
    }

    companion object {
        private const val BITS_PER_BYTE: Int = 8

        fun parse(cidr: String): IpRange {
            val parts: List<String> = cidr.split("/")
            require(parts.size == 2) { "CIDR 표기가 아닙니다: $cidr" }
            val network: InetAddress? = parseIpLiteral(parts[0])
            val prefixBits: Int? = parts[1].toIntOrNull()
            require(network != null && prefixBits != null) { "CIDR 표기가 아닙니다: $cidr" }
            require(prefixBits in 0..network.address.size * BITS_PER_BYTE) { "CIDR 의 길이가 범위를 벗어났습니다: $cidr" }
            return IpRange(network.address, prefixBits)
        }
    }
}
