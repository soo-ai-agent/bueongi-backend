package io.soo.bueongi.core.appinfo.api.response

data class AppInfoResponse(
    val serverVersion: String,
    val minVersion: String,
    val latestVersion: String,
    val ipCountryCode: String,
) {
    companion object {
        fun from(serverVersion: String, minVersion: String, latestVersion: String, ipCountryCode: String): AppInfoResponse {
            return AppInfoResponse(
                serverVersion = serverVersion,
                minVersion = minVersion,
                latestVersion = latestVersion,
                ipCountryCode = ipCountryCode,
            )
        }
    }
}
