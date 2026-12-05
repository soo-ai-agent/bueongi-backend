package io.soo.bueongi.core.admin.safetyspot.domain.status.model

// 지역을 모르는 지점은 화면에 "unknown", DB 에 빈 문자열로 적힌다.
data class StatusRegionCode(
    val shown: String,
) {
    val isUnknown: Boolean
        get() {
            return shown == SHOWN_UNKNOWN
        }

    val stored: String
        get() {
            if (isUnknown) {
                return STORED_UNKNOWN
            }
            return shown
        }

    companion object {
        private const val SHOWN_UNKNOWN: String = "unknown"
        private const val STORED_UNKNOWN: String = ""

        fun ofStored(storedCode: String): StatusRegionCode {
            val code: String = storedCode.trim()
            if (code == STORED_UNKNOWN) {
                return StatusRegionCode(SHOWN_UNKNOWN)
            }
            return StatusRegionCode(code)
        }
    }
}
