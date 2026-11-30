package io.soo.bueongi.core.route.domain.service

import io.soo.bueongi.core.route.domain.model.RouteCandidate
import io.soo.bueongi.storage.db.core.safetyspot.common.model.overlapMetersWith
import io.soo.bueongi.storage.db.core.safetyspot.common.model.pathLengthMeters
import org.springframework.stereotype.Component

@Component
class RouteCandidateMerger {
    // 같은 경로(identityKey)와 거의 같은 경로(90% 이상 겹침)를 버린다. 먼저 온 후보를 남긴다.
    fun merge(routeList: List<RouteCandidate>): List<RouteCandidate> {
        val addedKeys: HashSet<Long> = HashSet()
        val kept: ArrayList<RouteCandidate> = ArrayList()
        for (candidate in routeList) {
            val isSameRoute: Boolean = !addedKeys.add(candidate.identityKey)
            if (isSameRoute) {
                continue
            }
            if (isNearDuplicateOfAny(candidate, kept)) {
                continue
            }
            kept.add(candidate)
        }
        return kept
    }

    private fun isNearDuplicateOfAny(candidate: RouteCandidate, kept: List<RouteCandidate>): Boolean {
        for (keptCandidate in kept) {
            if (isNearDuplicate(candidate, keptCandidate)) {
                return true
            }
        }
        return false
    }

    // 두 경로가 15m 안으로 붙어 가는 길이가 짧은 쪽 길이의 90% 이상이면 거의 같은 경로다.
    // 한쪽 기준으로만 재면 짧은 경로가 긴 경로 안에 포함될 때를 놓쳐서, 양쪽으로 재어 큰 값을 쓴다.
    private fun isNearDuplicate(first: RouteCandidate, second: RouteCandidate): Boolean {
        val shorterMeters: Double = minOf(first.path.pathLengthMeters(), second.path.pathLengthMeters())
        if (shorterMeters <= 0.0) {
            return false
        }
        val overlapMeters: Double =
            maxOf(
                first.path.overlapMetersWith(second.path, MERGE_CORRIDOR_METERS),
                second.path.overlapMetersWith(first.path, MERGE_CORRIDOR_METERS),
            )
        return overlapMeters >= shorterMeters * MERGE_OVERLAP_RATIO
    }

    private companion object {
        // 서울 도심 이면도로 간격이 약 20m 라, 나란한 골목을 한 길로 뭉치지 않으려면 그보다 좁아야 한다.
        const val MERGE_CORRIDOR_METERS: Double = 15.0
        const val MERGE_OVERLAP_RATIO: Double = 0.90
    }
}
