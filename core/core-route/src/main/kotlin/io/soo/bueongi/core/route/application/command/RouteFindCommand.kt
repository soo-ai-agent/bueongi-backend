package io.soo.bueongi.core.route.application.command

import io.soo.bueongi.core.route.domain.model.SafetyPreference
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint

data class RouteFindCommand(
    val origin: GeoPoint,
    val destination: GeoPoint,
    val destinationName: String,
    val safetyPreference: SafetyPreference,
    val reroute: Boolean,
)
