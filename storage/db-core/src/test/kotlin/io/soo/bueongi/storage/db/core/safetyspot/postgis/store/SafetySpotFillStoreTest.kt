package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill
import org.assertj.core.api.Assertions.assertThat
import org.flywaydb.core.Flyway
import org.junit.jupiter.api.Assumptions.assumeTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Tag
import org.junit.jupiter.api.Test
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate
import org.springframework.jdbc.datasource.DriverManagerDataSource
import java.sql.DriverManager
import java.time.Instant

// 실제 PostGIS 에 대고 돈다. 접속할 DB 는 BUEONGI_DB_URL·USERNAME·PASSWORD 로 받고, 닿지 않으면 건너뛴다.
@Tag("context")
class SafetySpotFillStoreTest {
    private lateinit var store: SafetySpotFillStore
    private val now: Instant = Instant.parse("2026-11-28T03:00:00Z")

    @BeforeEach
    fun setUp() {
        val url: String = System.getenv("BUEONGI_DB_URL") ?: "jdbc:postgresql://localhost:5432/bueongi"
        val username: String = System.getenv("BUEONGI_DB_USERNAME") ?: "bueongi"
        val password: String = System.getenv("BUEONGI_DB_PASSWORD") ?: "bueongi"
        assumeTrue(canConnect(url, username, password), "PostGIS 에 닿지 않아 건너뜀: $url")

        val dataSource = DriverManagerDataSource(url, username, password)
        Flyway.configure().dataSource(dataSource).outOfOrder(true).load().migrate()
        val jdbc = NamedParameterJdbcTemplate(dataSource)
        jdbc.jdbcTemplate.execute("DELETE FROM safety_spot_fill")
        store = SafetySpotFillStore(jdbc)
    }

    @Test
    fun `저장한 진행 위치를 같은 종류와 범위로 다시 읽는다`() {
        val fill: SafetySpotFill =
            SafetySpotFill.start(SafetySpotType.POLICE, "nationwide", now).afterPage(1000, 900, totalPages = 4, last = false, now = now)

        store.save(fill)

        assertThat(store.find(SafetySpotType.POLICE, "nationwide")).isEqualTo(fill)
    }

    @Test
    fun `같은 범위를 다시 저장하면 한 줄을 고쳐 쓴다`() {
        val first: SafetySpotFill = SafetySpotFill.start(SafetySpotType.SECURITY_LAMP, "3860000", now)
        store.save(first)

        store.save(first.afterPage(10, 10, totalPages = null, last = true, now = now))

        val fillList: List<SafetySpotFill> = store.findByType(SafetySpotType.SECURITY_LAMP)
        assertThat(fillList).hasSize(1)
        assertThat(fillList.single().totalPages).isNull()
        assertThat(fillList.single().completed).isTrue()
    }

    private fun canConnect(url: String, username: String, password: String): Boolean {
        return try {
            DriverManager.getConnection(url, username, password).use { true }
        } catch (e: Exception) {
            false
        }
    }
}
