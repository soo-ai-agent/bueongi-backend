package io.soo.bueongi.core.auth.domain.service

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class KoreaAccessCheckerTest {
    private val checker = KoreaAccessChecker()

    @Test
    fun `한국 통신사 IP 는 통과한다`() {
        assertThat(checker.allows("211.234.0.1")).isTrue()
    }

    @Test
    fun `해외 IP 는 막는다`() {
        assertThat(checker.allows("8.8.8.8")).isFalse()
    }

    @Test
    fun `사설 주소와 루프백 주소는 통과한다 - 컨테이너 헬스체크와 같은 서버의 프록시다`() {
        assertThat(checker.allows("172.18.0.5")).isTrue()
        assertThat(checker.allows("127.0.0.1")).isTrue()
    }

    @Test
    fun `IP 가 아닌 글자는 이름으로 조회하지 않고 막는다`() {
        assertThat(checker.allows("localhost")).isFalse()
        assertThat(checker.allows("cafe")).isFalse()
        assertThat(checker.allows("999.1.1.1")).isFalse()
    }
}
