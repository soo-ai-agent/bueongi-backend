package io.soo.bueongi.core.auth.domain.model

import java.net.InetAddress
import java.net.UnknownHostException

private val IPV4_SHAPE: Regex = Regex("^\\d{1,3}(\\.\\d{1,3}){3}$")
private val IPV6_SHAPE: Regex = Regex("^[0-9a-fA-F:.]*:[0-9a-fA-F:.]*$")
private const val MAX_OCTET: Int = 255

// 숫자로 적은 IP 만 읽는다. InetAddress.getByName 은 IP 모양이 아닌 글자를 받으면 DNS 를 조회하므로,
// 요청 헤더에서 온 값을 그대로 넘기면 남이 정한 이름을 서버가 조회하게 된다.
fun parseIpLiteral(text: String): InetAddress? {
    if (!isIpv4Literal(text) && !IPV6_SHAPE.matches(text)) {
        return null
    }
    return try {
        InetAddress.getByName(text)
    } catch (_: UnknownHostException) {
        null
    }
}

private fun isIpv4Literal(text: String): Boolean {
    if (!IPV4_SHAPE.matches(text)) {
        return false
    }
    for (octet in text.split(".")) {
        if (octet.toInt() > MAX_OCTET) {
            return false
        }
    }
    return true
}
