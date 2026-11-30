package io.soo.bueongi.core.admin.safetyspot.domain.csv.service

import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.RegionCodeFinder

// 지역 코드 칸이 비어 있는 시설에 좌표로 찾은 지역 코드를 채운다. 찾은 값을 기억하므로 업로드 한 번에 하나씩 새로 만들어 쓴다.
// 지역 코드가 있어야 업로드가 그 지역에서 외부 API 로 받은 행을 지우고, 관리자 지역별 현황에 잡힌다.
// ponytail: 약 1km 칸(위경도 소수 2자리)마다 한 번만 찾는다 — 지역 경계 1km 안의 행은 이웃 지역으로 붙을 수 있다.
// 정확도가 문제되면 행정경계 폴리곤으로 바꾼다.
class CellRegionCodeFinder(
    private val regionCodeFinder: RegionCodeFinder,
) {
    private val regionCodeByCell: HashMap<String, String?> = HashMap()

    fun fillMissing(points: List<SafetySpotPoint>): List<SafetySpotPoint> {
        val filled: ArrayList<SafetySpotPoint> = ArrayList(points.size)
        for (point in points) {
            if (point.regionCode == null) {
                filled.add(point.copy(regionCode = find(point)))
            } else {
                filled.add(point)
            }
        }
        return filled
    }

    private fun find(point: SafetySpotPoint): String? {
        val cell: String = "%.2f,%.2f".format(point.lat, point.lng)
        if (!regionCodeByCell.containsKey(cell)) {
            regionCodeByCell[cell] = regionCodeFinder.find(point.toGeoPoint())
        }
        return regionCodeByCell[cell]
    }
}
