package io.soo.bueongi.core.route.domain.safety.service

import io.soo.bueongi.core.route.domain.safety.model.SafetyWeights
import io.soo.bueongi.support.util.SERVICE_ZONE
import org.springframework.stereotype.Component
import java.time.LocalTime
import java.time.ZonedDateTime

@Component
class SafetyWeightsCatalog {
    fun weightsAt(time: ZonedDateTime): SafetyWeights {
        if (isNight(time)) {
            return NIGHT
        }
        return DAY
    }

    fun isNight(time: ZonedDateTime): Boolean {
        val seoul: ZonedDateTime = time.withZoneSameInstant(SERVICE_ZONE)
        val monthIndex: Int = seoul.monthValue - 1
        val clockTime: LocalTime = seoul.toLocalTime()
        return clockTime < SUNRISE_BY_MONTH[monthIndex] || clockTime >= SUNSET_BY_MONTH[monthIndex]
    }

    private companion object {
        // 밤과 낮의 항목별 비율이다. 합이 1 이 되도록 합(밤 72, 낮 70)으로 나눈다.
        // 2026-11-30 안심귀갓길 항목(밤 28, 낮 30)을 자료가 없어 지우면서 남은 다섯 항목의 비율은 그대로 두고 다시 나눴다.
        // 점수는 자료가 있는 항목의 가중치 합으로 나눠 매기므로, 비율이 같으면 점수도 같다.
        val NIGHT: SafetyWeights =
            SafetyWeights(cctv = 14.0 / 72, lamp = 25.0 / 72, bell = 23.0 / 72, safehouse = 3.0 / 72, police = 7.0 / 72)
        val DAY: SafetyWeights =
            SafetyWeights(cctv = 25.0 / 70, lamp = 7.0 / 70, bell = 18.0 / 70, safehouse = 8.0 / 70, police = 12.0 / 70)

        // 서울 기준 월 중순 실측 일출 시각(KST, 오차 ±15분).
        val SUNRISE_BY_MONTH: List<LocalTime> =
            listOf(
                LocalTime.of(7, 46),
                LocalTime.of(7, 20),
                LocalTime.of(6, 41),
                LocalTime.of(5, 56),
                LocalTime.of(5, 23),
                LocalTime.of(5, 11),
                LocalTime.of(5, 24),
                LocalTime.of(5, 48),
                LocalTime.of(6, 13),
                LocalTime.of(6, 38),
                LocalTime.of(7, 8),
                LocalTime.of(7, 39),
            )

        // 서울 기준 월 중순 실측 일몰 시각(KST, 오차 ±15분).
        val SUNSET_BY_MONTH: List<LocalTime> =
            listOf(
                LocalTime.of(17, 33),
                LocalTime.of(18, 4),
                LocalTime.of(18, 32),
                LocalTime.of(18, 59),
                LocalTime.of(19, 25),
                LocalTime.of(19, 50),
                LocalTime.of(19, 51),
                LocalTime.of(19, 24),
                LocalTime.of(18, 43),
                LocalTime.of(17, 59),
                LocalTime.of(17, 24),
                LocalTime.of(17, 15),
            )
    }
}
