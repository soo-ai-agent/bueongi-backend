package io.soo.bueongi.core.share.application.command

data class LocationUpdateCommand(
    val lat: Double,
    val lng: Double,
    val remainingMeters: Double? = null,
    val remainingSeconds: Double? = null,
)
