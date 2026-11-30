package io.soo.bueongi.core.route.domain.service

import io.soo.bueongi.core.enums.RouteType
import io.soo.bueongi.core.route.domain.model.RouteCandidate
import io.soo.bueongi.core.route.domain.model.ScoredCandidate
import io.soo.bueongi.core.route.domain.model.ScoredRoute
import io.soo.bueongi.core.route.domain.safety.model.SafetyDataCoverage
import io.soo.bueongi.core.route.domain.safety.service.SafetyScorer
import org.springframework.stereotype.Component

// 후보마다 안전 점수를 매기고, 앱에 보여줄 유형(안심·빠름·일반)마다 경로 하나씩 고른다.
@Component
class RouteTypeAssigner(
    private val scorer: SafetyScorer,
) {
    internal fun assignOneRoutePerType(candidates: List<RouteCandidate>): List<ScoredRoute> {
        if (candidates.isEmpty()) {
            return emptyList()
        }
        val coverage: SafetyDataCoverage = scorer.findCoverage(candidates.map { it.path })
        val scoredCandidates: List<ScoredCandidate> = candidates.map { ScoredCandidate(it, scorer.score(it.path, coverage)) }

        val picks: Map<Int, RouteType> = pickIndexPerType(scoredCandidates)
        val scoredRoutes: ArrayList<ScoredRoute> = ArrayList()
        for ((index, type) in picks) {
            val candidate: ScoredCandidate = scoredCandidates[index]
            scoredRoutes.add(ScoredRoute(candidate.candidate, candidate.score, type))
        }
        return scoredRoutes
    }

    // 안심, 빠름, 일반 순서로 고른다. 앞에서 고른 후보는 뒤에서 다시 고르지 않는다. 동점이면 앞선 후보가 이긴다.
    private fun pickIndexPerType(candidates: List<ScoredCandidate>): Map<Int, RouteType> {
        val safeIndex: Int = pickSafe(candidates)
        val fastIndex: Int? = pickFast(candidates, safeIndex)
        val mainIndex: Int? = pickMain(candidates, safeIndex, fastIndex)

        val picks: LinkedHashMap<Int, RouteType> = LinkedHashMap()
        picks[safeIndex] = RouteType.SAFE
        if (fastIndex != null) {
            picks[fastIndex] = RouteType.FAST
        }
        if (mainIndex != null) {
            picks[mainIndex] = RouteType.MAIN
        }
        return picks
    }

    // 안심: 안전 점수가 가장 높은 후보.
    private fun pickSafe(candidates: List<ScoredCandidate>): Int {
        var bestIndex: Int = 0
        for (index in candidates.indices) {
            if (candidates[index].score.rank > candidates[bestIndex].score.rank) {
                bestIndex = index
            }
        }
        return bestIndex
    }

    // 빠름: 안심으로 고른 것을 뺀 나머지 중 시간이 가장 짧은 후보. 후보가 하나뿐이면 없다(null).
    private fun pickFast(candidates: List<ScoredCandidate>, safeIndex: Int): Int? {
        var bestIndex: Int? = null
        for (index in candidates.indices) {
            if (index == safeIndex) {
                continue
            }
            val timeSeconds: Int = candidates[index].candidate.timeSeconds
            if (bestIndex == null || timeSeconds < candidates[bestIndex].candidate.timeSeconds) {
                bestIndex = index
            }
        }
        return bestIndex
    }

    // 일반: 앞의 둘을 뺀 나머지 중 안전 점수가 가장 높은 후보. 남은 후보가 없으면 없다(null).
    // 우회 후보는 경유지를 강제해 모양이 꼬일 수 있어 일반 자리에는 쓰지 않는다.
    private fun pickMain(candidates: List<ScoredCandidate>, safeIndex: Int, fastIndex: Int?): Int? {
        var bestIndex: Int? = null
        for (index in candidates.indices) {
            if (index == safeIndex || index == fastIndex || candidates[index].candidate.isDetour) {
                continue
            }
            if (bestIndex == null || candidates[index].score.rank > candidates[bestIndex].score.rank) {
                bestIndex = index
            }
        }
        return bestIndex
    }
}
