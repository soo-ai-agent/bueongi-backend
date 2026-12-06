package io.soo.bueongi.core.share.api.request

import com.fasterxml.jackson.annotation.JsonAlias
import com.fasterxml.jackson.annotation.JsonProperty
import io.soo.bueongi.core.share.application.command.LocationUpdateCommand
import jakarta.validation.constraints.DecimalMax
import jakarta.validation.constraints.DecimalMin
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull

data class UpdateLocationRequest(
    @field:NotNull
    @field:DecimalMin("-90.0")
    @field:DecimalMax("90.0")
    val lat: Double?,
    @field:NotNull
    @field:DecimalMin("-180.0")
    @field:DecimalMax("180.0")
    val lng: Double?,
    @field:NotBlank
    @param:JsonProperty("owner_secret")
    val ownerSecret: String? = null,
    // 이미 설치된 옛 앱은 remaining_m·remaining_s 로 보내서 옛 이름도 받는다.
    @field:DecimalMin("0.0")
    @param:JsonProperty("remaining_meters")
    @param:JsonAlias("remaining_m")
    val remainingMeters: Double? = null,
    @field:DecimalMin("0.0")
    @param:JsonProperty("remaining_seconds")
    @param:JsonAlias("remaining_s")
    val remainingSeconds: Double? = null,
) {
    fun toCommand(): LocationUpdateCommand {
        return LocationUpdateCommand(
            lat = requireNotNull(lat) { "lat 은 @NotNull 검증을 통과했어야 한다" },
            lng = requireNotNull(lng) { "lng 도 동일" },
            remainingMeters = remainingMeters,
            remainingSeconds = remainingSeconds,
        )
    }
}
