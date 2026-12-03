package io.soo.bueongi.core.common.config

import io.soo.bueongi.support.logging.DIRECTION_COLUMN_WIDTH
import io.soo.bueongi.support.logging.DURATION_COLUMN_WIDTH
import io.soo.bueongi.support.logging.INBOUND_DIRECTION
import io.soo.bueongi.support.logging.LOG_COLUMN_SEPARATOR
import io.soo.bueongi.support.logging.STATUS_COLUMN_WIDTH
import io.soo.bueongi.support.logging.TARGET_COLUMN_WIDTH
import io.soo.bueongi.support.logging.padColumn
import io.soo.bueongi.support.logging.traceColumn

data class RequestLogLine(
    val method: String,
    val path: String,
    val status: Int,
    val durationMs: Long,
    // X-Client-Id 헤더를 보내지 않는 호출이 있다.
    val clientId: String?,
    val apiGroup: ApiGroup,
) {
    fun isError(): Boolean {
        return status >= CLIENT_ERROR_STATUS
    }

    fun format(): String {
        val columns: List<String> =
            listOf(
                padColumn("$INBOUND_DIRECTION ${apiGroupLabel()}", DIRECTION_COLUMN_WIDTH),
                padColumn("$status $method", STATUS_COLUMN_WIDTH),
                padColumn(shortPath(), TARGET_COLUMN_WIDTH),
                "${durationMs}ms".padStart(DURATION_COLUMN_WIDTH),
                traceColumn(),
                "👤 ${clientId ?: UNKNOWN_CLIENT}",
            )
        return columns.joinToString(LOG_COLUMN_SEPARATOR)
    }

    private fun apiGroupLabel(): String {
        return when (apiGroup) {
            ApiGroup.ADMIN -> "관리자"
            ApiGroup.USER -> "사용자"
        }
    }

    private fun shortPath(): String {
        if (path.length <= MAX_PATH_LENGTH) {
            return path
        }
        return path.take(MAX_PATH_LENGTH) + "…"
    }

    private companion object {
        const val CLIENT_ERROR_STATUS: Int = 400
        const val MAX_PATH_LENGTH: Int = 200
        const val UNKNOWN_CLIENT: String = "unknown"
    }
}
