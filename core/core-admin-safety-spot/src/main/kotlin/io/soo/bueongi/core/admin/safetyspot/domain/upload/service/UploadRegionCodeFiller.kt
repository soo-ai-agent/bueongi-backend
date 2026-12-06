package io.soo.bueongi.core.admin.safetyspot.domain.upload.service

import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.RegionCodeFinder
import org.springframework.stereotype.Component

// 지역 코드가 있어야 업로드가 그 지역에서 외부 API 로 받은 행을 지우고, 관리자 지역별 현황에 잡힌다.
@Component
class UploadRegionCodeFiller(
    private val regionCodeFinder: RegionCodeFinder,
) {
    fun fill(points: List<SafetySpotPoint>): List<SafetySpotPoint> {
        val regionCodeByCell: HashMap<String, String?> = HashMap()
        val filled: ArrayList<SafetySpotPoint> = ArrayList(points.size)
        for (point in points) {
            if (point.regionCode != null) {
                filled.add(point)
                continue
            }
            val regionCode: String? = findByCell(point, regionCodeByCell)
            filled.add(point.copy(regionCode = regionCode))
        }
        return filled
    }

    // ponytail: 약 1km 칸(위경도 소수 2자리)마다 한 번만 찾는다 — 지역 경계 1km 안의 행은 이웃 지역으로 붙을 수 있다.
    // 정확도가 문제되면 행정경계 폴리곤으로 바꾼다.
    private fun findByCell(point: SafetySpotPoint, regionCodeByCell: HashMap<String, String?>): String? {
        val cell: String = "%.2f,%.2f".format(point.lat, point.lng)
        if (!regionCodeByCell.containsKey(cell)) {
            regionCodeByCell[cell] = regionCodeFinder.find(point.toGeoPoint())
        }
        return regionCodeByCell[cell]
    }
}
