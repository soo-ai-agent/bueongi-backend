package io.soo.bueongi.core.route.domain.safety.service
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.route.domain.safety.model.SafetyDataCoverage
import io.soo.bueongi.core.route.domain.safety.model.SafetyItem
import io.soo.bueongi.core.route.domain.safety.model.SafetyScore
import io.soo.bueongi.core.route.domain.safety.model.SafetyScoreDetail
import io.soo.bueongi.core.route.domain.safety.model.SafetySpotCounts
import io.soo.bueongi.core.route.domain.safety.model.SafetyWeights
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafePath
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.overlapMetersWith
import io.soo.bueongi.storage.db.core.safetyspot.common.model.pathLengthMeters
import io.soo.bueongi.storage.db.core.safetyspot.common.model.pickPointsAlong
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotSource
import io.soo.bueongi.support.util.zonedAt
import org.springframework.stereotype.Component
import java.time.Clock
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

@Component
class SafetyScorer(
    private val safetySpots: SafetySpotSource,
    private val weightsCatalog: SafetyWeightsCatalog = SafetyWeightsCatalog(),
    private val clock: Clock = Clock.systemUTC(),
) {
    fun coverageOf(paths: List<List<GeoPoint>>): SafetyDataCoverage {
        val scorePoints: List<GeoPoint> = paths.flatMap { it.pickPointsAlong(SCORE_POINT_SPACING_METERS, MAX_SCORE_POINTS) }
        val spotTypesNear: Set<SafetySpotType> = safetySpots.findTypesNear(scorePoints, DATA_PRESENCE_RADIUS_METERS)
        val covered: MutableSet<SafetyItem> = LinkedHashSet()
        for (item in SafetyItem.entries) {
            if (hasDataNear(item, scorePoints, spotTypesNear)) {
                covered.add(item)
            }
        }
        return SafetyDataCoverage(covered)
    }

    fun score(path: List<GeoPoint>): SafetyScore {
        val coverage: SafetyDataCoverage = coverageOf(listOf(path))
        return score(path, coverage)
    }

    fun score(path: List<GeoPoint>, coverage: SafetyDataCoverage): SafetyScore {
        val lengthMeters: Double = path.pathLengthMeters()
        val routeKm: Double = lengthMeters / 1000.0
        var km: Double = MIN_DIVISOR_KM
        if (routeKm > 0) {
            km = routeKm
        }

        val counts: SafetySpotCounts = countNearby(path)
        val safePathOverlap: Double = safePathOverlapRatio(path, lengthMeters)
        val weights: SafetyWeights = weightsCatalog.weightsAt(zonedAt(clock.millis()))
        val fills: Map<SafetyItem, Double> = fillsOf(counts, km, safePathOverlap)
        val normalized: Double? = normalizedScore(fills, weights, coverage)
        var score: Int? = null
        if (normalized != null) {
            val penalized: Double = applyRiskPenalty(normalized, counts.crimeProneArea, km)
            score = (penalized * 100).roundToInt()
        }

        return SafetyScore(
            score = score,
            scoreDetail =
                SafetyScoreDetail(
                    routeKm = round3(routeKm),
                    cctvDensity = round2(counts.cctv / km),
                    lampDensity = round2(counts.lamp / km),
                    bellDensity = round2(counts.bell / km),
                    safehouseCount = counts.safehouse,
                    policeCount = counts.police,
                    safePathOverlap = round3(safePathOverlap),
                    crimeProneAreaCount = counts.crimeProneArea,
                    scoredItems = coverage.covered.map { it.wireName },
                    unscoredItems = coverage.missing.map { it.wireName },
                    scoredItemRatio = round3(coveredWeight(weights, coverage)),
                ),
        )
    }

    private fun hasDataNear(item: SafetyItem, scorePoints: List<GeoPoint>, spotTypesNear: Set<SafetySpotType>): Boolean {
        if (item == SafetyItem.SAFE_PATH) {
            return hasSafePathNear(scorePoints)
        }
        for (type in SPOT_TYPES_BY_ITEM.getValue(item)) {
            if (type in spotTypesNear) {
                return true
            }
        }
        return false
    }

    private fun hasSafePathNear(scorePoints: List<GeoPoint>): Boolean {
        for (safePath in safetySpots.safePaths) {
            for (coord in safePath.coords) {
                for (point in scorePoints) {
                    if (coord.distanceMetersTo(point) <= DATA_PRESENCE_RADIUS_METERS) {
                        return true
                    }
                }
            }
        }
        return false
    }

    private fun countNearby(path: List<GeoPoint>): SafetySpotCounts {
        val spots: List<SafetySpotPoint> = safetySpots.findAlongPath(COUNTED_SPOT_TYPES, path, DEFAULT_CORRIDOR_METERS)
        val countByType: Map<SafetySpotType, Int> = spots.groupingBy { it.type }.eachCount()
        val riskSpots: List<SafetySpotPoint> =
            safetySpots.findAlongPath(
                listOf(SafetySpotType.CRIME_PRONE_AREA),
                path,
                RISK_CORRIDOR_METERS,
            )
        return SafetySpotCounts(
            cctv = countByType[SafetySpotType.CCTV] ?: 0,
            lamp = (countByType[SafetySpotType.STREET_LAMP] ?: 0) + (countByType[SafetySpotType.SECURITY_LAMP] ?: 0),
            bell = countByType[SafetySpotType.BELL] ?: 0,
            safehouse = countByType[SafetySpotType.SAFEHOUSE] ?: 0,
            police = countByType[SafetySpotType.POLICE] ?: 0,
            crimeProneArea = riskSpots.size,
        )
    }

    private fun safePathOverlapRatio(path: List<GeoPoint>, lengthMeters: Double): Double {
        if (lengthMeters <= 0 || safetySpots.safePaths.isEmpty()) {
            return 0.0
        }
        var bestSingleRouteOverlapRatio: Double = 0.0
        for (safePath: SafePath in safetySpots.safePaths) {
            if (safePath.coords.size < 2) {
                continue
            }
            val overlap: Double = path.overlapMetersWith(safePath.coords, DEFAULT_CORRIDOR_METERS)
            bestSingleRouteOverlapRatio = maxOf(bestSingleRouteOverlapRatio, overlap / lengthMeters)
        }
        return min(1.0, bestSingleRouteOverlapRatio)
    }

    private fun fillsOf(counts: SafetySpotCounts, km: Double, safePathOverlap: Double): Map<SafetyItem, Double> {
        return mapOf(
            SafetyItem.CCTV to densityAndCountFill(counts.cctv, km, HALF_CCTV_PER_KM),
            SafetyItem.LAMP to densityAndCountFill(counts.lamp, km, HALF_LAMP_PER_KM),
            SafetyItem.BELL to densityAndCountFill(counts.bell, km, HALF_BELL_PER_KM),
            SafetyItem.SAFEHOUSE to fill(counts.safehouse.toDouble(), HALF_SAFEHOUSE_COUNT),
            SafetyItem.POLICE to fill(counts.police.toDouble(), HALF_POLICE_COUNT),
            SafetyItem.SAFE_PATH to safePathOverlap,
        )
    }

    // 밀도만 보면 시설을 더 많이 지나는 긴 경로가 밀도 희석으로 점수를 못 받는다 — 밀도 채움과 개수 채움을 반씩 섞는다.
    private fun densityAndCountFill(count: Int, km: Double, halfDensityPerKm: Double): Double {
        val densityFill: Double = fill(count / km, halfDensityPerKm)
        val countFill: Double = fill(count.toDouble(), halfDensityPerKm * HALF_COUNT_ROUTE_KM)
        return (densityFill + countFill) / 2
    }

    private fun normalizedScore(fills: Map<SafetyItem, Double>, weights: SafetyWeights, coverage: SafetyDataCoverage): Double? {
        val totalWeight: Double = coveredWeight(weights, coverage)
        if (totalWeight <= 0) {
            return null
        }
        var weighted: Double = 0.0
        for (item in SafetyItem.entries) {
            if (!coverage.has(item)) {
                continue
            }
            weighted += weights.byItem.getValue(item) * fills.getValue(item)
        }
        return weighted / totalWeight
    }

    private fun coveredWeight(weights: SafetyWeights, coverage: SafetyDataCoverage): Double {
        var total: Double = 0.0
        for (item in SafetyItem.entries) {
            if (coverage.has(item)) {
                total += weights.byItem.getValue(item)
            }
        }
        return total
    }

    private fun applyRiskPenalty(normalized: Double, riskCount: Int, km: Double): Double {
        if (riskCount <= 0) {
            return normalized
        }
        val penalty: Double = MAX_RISK_PENALTY * saturate(riskCount / km, SAT_RISK_PER_KM)
        return max(0.0, normalized - penalty)
    }

    private fun fill(value: Double, halfPoint: Double): Double {
        if (value <= 0 || halfPoint <= 0) {
            return 0.0
        }
        return value / (value + halfPoint)
    }

    private fun saturate(value: Double, saturationCeiling: Double): Double {
        if (saturationCeiling <= 0) {
            return 0.0
        }
        return max(0.0, min(1.0, value / saturationCeiling))
    }

    private fun round2(value: Double): Double {
        return (value * 100).roundToInt() / 100.0
    }

    private fun round3(value: Double): Double {
        return (value * 1000).roundToInt() / 1000.0
    }

    companion object {
        const val DEFAULT_CORRIDOR_METERS: Double = 30.0

        // 실측(2026-08-24, 전국 무작위 1.5km 구간 300개): 자료가 실린 항목은 반경 1km 안에 최소 3건, 안 실린 항목은 3km 까지 0건.
        const val DATA_PRESENCE_RADIUS_METERS: Double = 1_000.0

        const val SCORE_POINT_SPACING_METERS: Double = 500.0

        const val MAX_SCORE_POINTS: Int = 40

        private const val MIN_DIVISOR_KM: Double = 0.001

        // 아래 세 값은 실측(2026-08-24, 전국 무작위 1.5km 구간 300개) 비영 밀도 중앙값이다.
        const val HALF_CCTV_PER_KM: Double = 2.7

        const val HALF_LAMP_PER_KM: Double = 6.0

        const val HALF_BELL_PER_KM: Double = 1.3

        // 개수 반포화점 = 밀도 반포화점 × 실측 구간 길이 — 밀도와 같은 실측(1.5km 구간 300개)에서 파생한 값이다.
        const val HALF_COUNT_ROUTE_KM: Double = 1.5

        const val HALF_SAFEHOUSE_COUNT: Double = 1.0

        const val HALF_POLICE_COUNT: Double = 1.0

        const val RISK_CORRIDOR_METERS: Double = 100.0

        const val SAT_RISK_PER_KM: Double = 2.0

        const val MAX_RISK_PENALTY: Double = 0.20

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
                SafetyItem.SAFE_PATH to emptyList(),
            )
    }
}
