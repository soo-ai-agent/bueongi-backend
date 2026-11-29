package io.soo.bueongi.support.util

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class FetchedPageTest {
    @Test
    fun `전체 건수를 알면 쪽 수를 올림으로 세고 마지막 쪽에서 끝낸다`() {
        val page: FetchedPage<Int> = FetchedPage.of(listOf(1), pageNo = 3, rowCount = 1, pageSize = 1000, totalCount = 2001)

        assertThat(page.totalPages).isEqualTo(3)
        assertThat(page.last).isTrue()
    }

    @Test
    fun `쪽 크기보다 적게 받아도 뒤에 쪽이 남았으면 끝이 아니다`() {
        val page: FetchedPage<Int> = FetchedPage.of(listOf(1), pageNo = 1, rowCount = 900, pageSize = 1000, totalCount = 2001)

        assertThat(page.last).isFalse()
    }

    @Test
    fun `전체 건수를 모르면 쪽 크기보다 적게 받은 쪽을 끝으로 본다`() {
        val page: FetchedPage<Int> = FetchedPage.of(listOf(1), pageNo = 2, rowCount = 10, pageSize = 1000, totalCount = null)

        assertThat(page.totalPages).isNull()
        assertThat(page.last).isTrue()
    }
}
