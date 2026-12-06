package io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.model

import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.error.InvalidCsvPageException

// 쪽 번호나 쪽 크기가 범위 밖이면 만들 때 InvalidCsvPageException 을 던진다.
data class CsvViewerPageRange(
    val page: Int,
    val size: Int,
) {
    init {
        if (page < 0 || size < 1 || size > MAX_SIZE) {
            throw InvalidCsvPageException(page, size, MAX_SIZE)
        }
    }

    fun isOnPage(matchedIndex: Int): Boolean {
        val firstOnPage: Int = page * size
        return matchedIndex >= firstOnPage && matchedIndex < firstOnPage + size
    }

    private companion object {
        const val MAX_SIZE: Int = 200
    }
}
