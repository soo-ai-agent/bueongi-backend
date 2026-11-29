package io.soo.bueongi.support.util

// 쪽 단위로 주는 외부 API 의 한 쪽. totalPages 는 원천이 전체 건수를 안 알려 주면 null 이다.
data class FetchedPage<T>(
    val items: List<T>,
    val totalPages: Int?,
    val last: Boolean,
) {
    companion object {
        // 원천이 쪽 크기보다 적게 주는 쪽이 중간에도 있어(실측), 전체 건수를 알면 쪽 번호로 끝을 판단한다.
        fun <T> of(items: List<T>, pageNo: Int, rowCount: Int, pageSize: Int, totalCount: Long?): FetchedPage<T> {
            if (totalCount == null) {
                return FetchedPage(items, totalPages = null, last = rowCount < pageSize)
            }
            val totalPages: Int = ((totalCount + pageSize - 1) / pageSize).toInt()
            return FetchedPage(items, totalPages = totalPages, last = rowCount == 0 || pageNo >= totalPages)
        }
    }
}
