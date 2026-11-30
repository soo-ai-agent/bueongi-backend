package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Tag
import org.junit.jupiter.api.Test
import java.time.Instant

// 실제 PostGIS 에 대고 돈다. 접속할 DB 는 BUEONGI_DB_URL·USERNAME·PASSWORD 로 받고, 닿지 않으면 건너뛴다.
// 종류와 범위 두 칸이 합쳐 키라, 같은 범위를 다시 저장하면 새 줄이 아니라 그 줄을 고쳐 쓰는지를 본다.
@Tag("context")
class SafetySpotFillRepositoryTest {
    private lateinit var db: PostgisTestDb
    private lateinit var repository: SafetySpotFillRepository
    private val now: Instant = Instant.parse("2026-11-28T03:00:00Z")

    @BeforeEach
    fun setUp() {
        db = PostgisTestDb()
        db.jdbc.jdbcTemplate.execute("DELETE FROM safety_spot_fill")
        repository = db.repository(SafetySpotFillRepository::class.java)
    }

    @Test
    fun `저장한 진행 위치를 같은 종류와 범위로 다시 읽는다`() {
        val fill: SafetySpotFill =
            SafetySpotFill.start(SafetySpotType.POLICE, "nationwide", now).afterPage(1000, 900, totalPages = 4, last = false, now = now)

        db.transactions.executeWithoutResult { repository.save(fill) }

        assertThat(repository.findByTypeCodeAndScope(SafetySpotType.POLICE.code, "nationwide")).isEqualTo(fill)
    }

    @Test
    fun `같은 범위를 다시 저장하면 한 줄을 고쳐 쓴다`() {
        val first: SafetySpotFill = SafetySpotFill.start(SafetySpotType.SECURITY_LAMP, "3860000", now)
        db.transactions.executeWithoutResult { repository.save(first) }

        val next: SafetySpotFill = first.afterPage(10, 10, totalPages = null, last = true, now = now)
        db.transactions.executeWithoutResult { repository.save(next) }

        val fillList: List<SafetySpotFill> = repository.findByTypeCodeOrderByUpdatedAtDesc(SafetySpotType.SECURITY_LAMP.code)
        assertThat(fillList).hasSize(1)
        assertThat(fillList.single().totalPages).isNull()
        assertThat(fillList.single().completed).isTrue()
    }
}
