package io.soo.bueongi.core.auth.domain.model

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import java.net.InetAddress

class IpRangeTest {
    @Test
    fun `길이가 8의 배수가 아닌 대역도 마지막 주소까지만 담는다`() {
        val range: IpRange = IpRange.parse("1.16.0.0/14")

        assertThat(range.contains(InetAddress.getByName("1.19.255.255"))).isTrue()
        assertThat(range.contains(InetAddress.getByName("1.20.0.0"))).isFalse()
    }

    @Test
    fun `IPv6 대역은 IPv4 주소를 담지 않는다`() {
        val range: IpRange = IpRange.parse("2001:220::/32")

        assertThat(range.contains(InetAddress.getByName("2001:220::1"))).isTrue()
        assertThat(range.contains(InetAddress.getByName("32.1.2.32"))).isFalse()
    }
}
