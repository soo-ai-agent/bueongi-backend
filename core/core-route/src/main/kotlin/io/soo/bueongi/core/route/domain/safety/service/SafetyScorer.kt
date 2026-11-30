package io.soo.bueongi.core.route.domain.safety.service

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.route.domain.safety.model.SafetyDataCoverage
import io.soo.bueongi.core.route.domain.safety.model.SafetyItem
import io.soo.bueongi.core.route.domain.safety.model.SafetyScore
import io.soo.bueongi.core.route.domain.safety.model.SafetyScoreDetail
import io.soo.bueongi.core.route.domain.safety.model.SafetySpotCounts
import io.soo.bueongi.core.route.domain.safety.model.SafetyWeights
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.pathLengthMeters
import io.soo.bueongi.storage.db.core.safetyspot.common.model.pickPointsAlong
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotSource
import io.soo.bueongi.support.util.zonedAt
import org.springframework.stereotype.Component
import java.time.Clock

// 경로의 안전 점수를 매긴다. 경로 근처 시설을 시설 저장소에서 읽어 세고, 점수 계산은 SafetyScoreCalculator 에 맡긴다.
@Component
class SafetyScorer(
    private val safetySpots: SafetySpotSource,
    private val weightsCatalog: SafetyWeightsCatalog = SafetyWeightsCatalog(),
    private val clock: Clock = Clock.systemUTC(),
) {
    private val calculator: SafetyScoreCalculator = SafetyScoreCalculator()

    // 경로들 주변에 자료가 실린 점수 항목. 자료가 아예 없는 항목은 점수에서 빼야 0점으로 깎이지 않는다.
    // 후보 경로를 같은 기준으로 비교하려고 후보 전체에 대해 한 번 구한다.
    fun findCoverage(paths: List<List<GeoPoint>>): SafetyDataCoverage {
        val scorePoints: ArrayList<GeoPoint> = ArrayList()
        for (path in paths) {
            scorePoints.addAll(path.pickPointsAlong(SCORE_POINT_SPACING_METERS, MAX_SCORE_POINTS))
        }
        val spotTypesNear: Set<SafetySpotType> = safetySpots.findTypesNear(scorePoints, DATA_PRESENCE_RADIUS_METERS)
        val covered: LinkedHashSet<SafetyItem> = LinkedHashSet()
        for (item in SafetyItem.entries) {
            if (hasDataNear(item, spotTypesNear)) {
                covered.add(item)
            }
        }
        return SafetyDataCoverage(covered)
    }

    fun score(path: List<GeoPoint>): SafetyScore {
        val coverage: SafetyDataCoverage = findCoverage(listOf(path))
        return score(path, coverage)
    }

    fun score(path: List<GeoPoint>, coverage: SafetyDataCoverage): SafetyScore {
        val routeKm: Double = path.pathLengthMeters() / 1000.0
        val km: Double = divisorKm(routeKm)
        val counts: SafetySpotCounts = countAlong(path)
        val weights: SafetyWeights = weightsCatalog.weightsAt(zonedAt(clock.millis()))

        val score: Int? = calculator.calculate(counts, km, weights, coverage)
        val detail: SafetyScoreDetail = SafetyScoreDetail.from(routeKm, km, counts, coverage, weights)
        return SafetyScore(score = score, scoreDetail = detail)
    }

    private fun hasDataNear(item: SafetyItem, spotTypesNear: Set<SafetySpotType>): Boolean {
        for (type in SPOT_TYPES_BY_ITEM.getValue(item)) {
            if (type in spotTypesNear) {
                return true
            }
        }
        return false
    }

    // 범죄주의구간은 구간이라 다른 시설보다 넓게(100m) 본다.
    private fun countAlong(path: List<GeoPoint>): SafetySpotCounts {
        val spots: List<SafetySpotPoint> = safetySpots.findAlongPath(COUNTED_SPOT_TYPES, path, DEFAULT_CORRIDOR_METERS)
        val riskTypes: List<SafetySpotType> = listOf(SafetySpotType.CRIME_PRONE_AREA)
        val riskSpots: List<SafetySpotPoint> = safetySpots.findAlongPath(riskTypes, path, RISK_CORRIDOR_METERS)

        val countByType: HashMap<SafetySpotType, Int> = HashMap()
        for (spot in spots) {
            countByType[spot.type] = (countByType[spot.type] ?: 0) + 1
        }
        val streetLamps: Int = countByType[SafetySpotType.STREET_LAMP] ?: 0
        val securityLamps: Int = countByType[SafetySpotType.SECURITY_LAMP] ?: 0
        return SafetySpotCounts(
            cctv = countByType[SafetySpotType.CCTV] ?: 0,
            lamp = streetLamps + securityLamps,
            bell = countByType[SafetySpotType.BELL] ?: 0,
            safehouse = countByType[SafetySpotType.SAFEHOUSE] ?: 0,
            police = countByType[SafetySpotType.POLICE] ?: 0,
            crimeProneArea = riskSpots.size,
        )
    }

    // 출발지와 도착지가 같아 길이가 0 인 경로도 밀도를 나눌 수 있게 아주 작은 길이로 나눈다.
    private fun divisorKm(routeKm: Double): Double {
        if (routeKm > 0) {
            return routeKm
        }
        return MIN_DIVISOR_KM
    }

    companion object {
        const val DEFAULT_CORRIDOR_METERS: Double = 30.0

        // 실측(2026-08-24, 전국 무작위 1.5km 구간 300개): 자료가 실린 항목은 반경 1km 안에 최소 3건, 안 실린 항목은 3km 까지 0건.
        const val DATA_PRESENCE_RADIUS_METERS: Double = 1_000.0

        const val SCORE_POINT_SPACING_METERS: Double = 500.0

        const val MAX_SCORE_POINTS: Int = 40

        const val RISK_CORRIDOR_METERS: Double = 100.0

        private const val MIN_DIVISOR_KM: Double = 0.001

        private val COUNTED_SPOT_TYPES: List<SafetySpotType> =
            listOf(
                SafetySpotType.CCTV,
                SafetySpotType.STREET_LAMP,
                SafetySpotType.SECURITY_LAMP,
                SafetySpotType.BELL,
                SafetySpotType.SAFEHOUSE,
                SafetySpotType.POLICE,
            )

        private val SPOT_TYPES_BY_ITEM: Map<SafetyItem, List<SafetySpotType>> =
            mapOf(
                SafetyItem.CCTV to listOf(SafetySpotType.CCTV),
                SafetyItem.LAMP to listOf(SafetySpotType.STREET_LAMP, SafetySpotType.SECURITY_LAMP),
                SafetyItem.BELL to listOf(SafetySpotType.BELL),
                SafetyItem.SAFEHOUSE to listOf(SafetySpotType.SAFEHOUSE),
                SafetyItem.POLICE to listOf(SafetySpotType.POLICE),
            )
    }
}
