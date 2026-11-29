package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import com.fasterxml.jackson.databind.ObjectMapper
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.GeoPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotRefreshRecord
import io.soo.bueongi.storage.db.core.safetyspot.file.store.SafetySpotCdnFiles
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Tag
import org.junit.jupiter.api.Test
import java.time.Clock
import java.time.Instant
import java.time.ZoneOffset

@Tag("context")
class PostgisSafetySpotStoreTest {
    private lateinit var store: PostgisSafetySpotStore

    @BeforeEach
    fun setUp() {
        val db = PostgisTestDb()
        db.jdbc.jdbcTemplate.execute("DELETE FROM safety_spot; DELETE FROM safety_spot_slice;")
        store =
            PostgisSafetySpotStore(
                repository = db.repository(SafetySpotRepository::class.java),
                jdbc = db.jdbc,
                transactions = db.transactions,
                cdnFiles = SafetySpotCdnFiles("no-such-dir", ObjectMapper()),
                clock = Clock.fixed(Instant.parse("2026-11-29T00:00:00Z"), ZoneOffset.UTC),
            )
    }

    @Test
    fun `경로 30m 안의 시설만 찾는다`() {
        val path: List<GeoPoint> = listOf(GeoPoint(37.5000, 127.0000), GeoPoint(37.5000, 127.0100))
        val near: SafetySpotPoint = cctv(37.50020, 127.0050)
        val far: SafetySpotPoint = cctv(37.50040, 127.0050)
        store.replaceUpload(SafetySpotType.CCTV, listOf(near, far))

        val found: List<SafetySpotPoint> = store.findAlongPath(listOf(SafetySpotType.CCTV), path, 30.0)

        assertThat(found).containsExactly(near)
    }

    @Test
    fun `같은 좌표는 한 곳으로 세고 외부 API 출처를 남긴다`() {
        val center = GeoPoint(37.5, 127.0)
        store.appendNew(SafetySpotType.SECURITY_LAMP, "3110000", listOf(lamp(37.5, 127.0, name = "API", region = "3110000")))
        store.replaceUpload(SafetySpotType.SECURITY_LAMP, listOf(lamp(37.5, 127.0, name = "업로드", region = "3000000")))

        val found: List<SafetySpotPoint> = store.findWithinRadius(listOf(SafetySpotType.SECURITY_LAMP), center, 10.0)

        assertThat(found.map { it.name }).containsExactly("API")
    }

    @Test
    fun `업로드에 든 지역의 API 조각은 업로드할 때 지운다`() {
        store.appendNew(SafetySpotType.SECURITY_LAMP, "5340000", listOf(lamp(35.10, 128.0, name = "API", region = "5340000")))

        store.replaceUpload(SafetySpotType.SECURITY_LAMP, listOf(lamp(35.00, 128.0, name = "업로드", region = "5340000")))

        assertThat(store.findByRegion(SafetySpotType.SECURITY_LAMP, "5340000").map { it.name }).containsExactly("업로드")
    }

    @Test
    fun `이미 있는 좌표는 API 로 받아도 넣지 않는다`() {
        store.replaceUpload(SafetySpotType.SECURITY_LAMP, listOf(lamp(37.5, 127.0, name = "업로드", region = "3000000")))

        val appended: Int =
            store.appendNew(
                SafetySpotType.SECURITY_LAMP,
                "3110000",
                listOf(
                    lamp(37.500001, 127.000001, name = "같은 좌표", region = "3110000"),
                    lamp(37.6, 127.1, name = "새 좌표", region = "3110000"),
                ),
            )

        assertThat(appended).isEqualTo(1)
        assertThat(store.findByRegion(SafetySpotType.SECURITY_LAMP, "3110000").map { it.name }).containsExactly("새 좌표")
    }

    @Test
    fun `한 번에 받은 묶음 안에서 좌표가 같은 것은 하나만 넣는다`() {
        val twice: List<SafetySpotPoint> =
            listOf(
                lamp(37.5, 127.0, name = "첫째", region = "3110000"),
                lamp(37.5, 127.0, name = "둘째", region = "3110000"),
            )

        val appended: Int = store.appendNew(SafetySpotType.SECURITY_LAMP, "3110000", twice)

        assertThat(appended).isEqualTo(1)
    }

    @Test
    fun `같은 좌표라도 종류가 다르면 넣는다`() {
        store.replaceUpload(SafetySpotType.CCTV, listOf(cctv(37.5, 127.0)))

        val appended: Int =
            store.appendNew(SafetySpotType.SECURITY_LAMP, "3110000", listOf(lamp(37.5, 127.0, name = "보안등", region = "3110000")))

        assertThat(appended).isEqualTo(1)
    }

    @Test
    fun `다시 받아도 전에 받은 API 데이터는 지우지 않는다`() {
        store.appendNew(
            SafetySpotType.POLICE,
            "nationwide",
            listOf(SafetySpotPoint(SafetySpotType.POLICE, 37.5, 127.0, regionCode = "11110")),
        )

        store.appendNew(
            SafetySpotType.POLICE,
            "nationwide",
            listOf(SafetySpotPoint(SafetySpotType.POLICE, 37.6, 127.1, regionCode = "11110")),
        )

        assertThat(store.findByRegion(SafetySpotType.POLICE, "11110")).hasSize(2)
    }

    @Test
    fun `여러 지점 중 한 곳에서라도 반경 안에 있는 종류를 찾는다`() {
        store.replaceUpload(SafetySpotType.CCTV, listOf(cctv(37.5, 127.0)))
        store.replaceUpload(SafetySpotType.SECURITY_LAMP, listOf(lamp(37.6, 127.1, name = "보안등", region = "3000000")))
        val farPoint = GeoPoint(35.0, 129.0)

        val found: Set<SafetySpotType> = store.findTypesNear(listOf(farPoint, GeoPoint(37.5001, 127.0)), 100.0)

        assertThat(found).containsExactly(SafetySpotType.CCTV)
    }

    @Test
    fun `한 파일 안에서 좌표가 같은 줄은 하나만 넣는다`() {
        store.replaceUpload(SafetySpotType.CCTV, listOf(cctv(37.5, 127.0), cctv(37.5, 127.0)))

        assertThat(store.countByOrigin(SafetySpotType.CCTV).fileCount).isEqualTo(1)
    }

    @Test
    fun `여러 종류를 요청한 종류 순서로 돌려준다`() {
        store.replaceUpload(SafetySpotType.CCTV, listOf(cctv(37.5, 127.0)))
        store.replaceUpload(SafetySpotType.SECURITY_LAMP, listOf(lamp(37.5, 127.0, name = "보안등", region = "3000000")))
        val lampFirst: List<SafetySpotType> = listOf(SafetySpotType.SECURITY_LAMP, SafetySpotType.CCTV)

        val found: List<SafetySpotPoint> = store.findWithinRadius(lampFirst, GeoPoint(37.5, 127.0), 10.0)

        assertThat(found.map { it.type }).isEqualTo(lampFirst)
    }

    @Test
    fun `업로드하면 그 시각과 넘긴 줄 수가 마지막 업로드로 남는다`() {
        store.replaceUpload(SafetySpotType.CCTV, listOf(cctv(37.5, 127.0), cctv(37.6, 127.1)))

        val record: SafetySpotRefreshRecord? = store.findLastUpload(SafetySpotType.CCTV)

        assertThat(
            record,
        ).isEqualTo(SafetySpotRefreshRecord(savedAtMs = Instant.parse("2026-11-29T00:00:00Z").toEpochMilli(), replacedCount = 2))
    }

    private fun cctv(lat: Double, lng: Double): SafetySpotPoint {
        return SafetySpotPoint(SafetySpotType.CCTV, lat, lng)
    }

    private fun lamp(lat: Double, lng: Double, name: String, region: String): SafetySpotPoint {
        return SafetySpotPoint(SafetySpotType.SECURITY_LAMP, lat, lng, name = name, regionCode = region)
    }
}
