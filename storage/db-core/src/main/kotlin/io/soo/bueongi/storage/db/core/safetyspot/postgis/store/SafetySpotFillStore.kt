package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill
import org.springframework.jdbc.core.RowMapper
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate
import org.springframework.stereotype.Repository
import java.sql.ResultSet
import java.sql.Timestamp

@Repository
class SafetySpotFillStore(
    private val jdbc: NamedParameterJdbcTemplate,
) {
    fun find(type: SafetySpotType, scope: String): SafetySpotFill? {
        val params: MapSqlParameterSource =
            MapSqlParameterSource()
                .addValue("type", type.cdnType)
                .addValue("scope", scope)
        return jdbc.query(FIND_SQL, params, fillMapper(type)).firstOrNull()
    }

    fun findByType(type: SafetySpotType): List<SafetySpotFill> {
        val params: MapSqlParameterSource = MapSqlParameterSource().addValue("type", type.cdnType)
        return jdbc.query(FIND_BY_TYPE_SQL, params, fillMapper(type))
    }

    fun save(fill: SafetySpotFill) {
        val params: MapSqlParameterSource =
            MapSqlParameterSource()
                .addValue("type", fill.type.cdnType)
                .addValue("scope", fill.scope)
                .addValue("nextPage", fill.nextPage)
                .addValue("totalPages", fill.totalPages)
                .addValue("callCount", fill.callCount)
                .addValue("receivedCount", fill.receivedCount)
                .addValue("savedCount", fill.savedCount)
                .addValue("completed", fill.completed)
                .addValue("updatedAt", Timestamp.from(fill.updatedAt))
        jdbc.update(SAVE_SQL, params)
    }

    private fun fillMapper(type: SafetySpotType): RowMapper<SafetySpotFill> {
        return RowMapper { rs: ResultSet, _: Int ->
            // 전체 쪽 수는 원천이 전체 건수를 안 주면 NULL 이다.
            var totalPages: Int? = rs.getInt("total_pages")
            if (rs.wasNull()) {
                totalPages = null
            }
            SafetySpotFill(
                type = type,
                scope = rs.getString("scope"),
                nextPage = rs.getInt("next_page"),
                totalPages = totalPages,
                callCount = rs.getInt("call_count"),
                receivedCount = rs.getInt("received_count"),
                savedCount = rs.getInt("saved_count"),
                completed = rs.getBoolean("completed"),
                updatedAt = rs.getTimestamp("updated_at").toInstant(),
            )
        }
    }

    private companion object {
        const val COLUMNS: String = "scope, next_page, total_pages, call_count, received_count, saved_count, completed, updated_at"

        const val FIND_SQL: String = "SELECT $COLUMNS FROM safety_spot_fill WHERE type = :type AND scope = :scope"

        const val FIND_BY_TYPE_SQL: String = "SELECT $COLUMNS FROM safety_spot_fill WHERE type = :type ORDER BY updated_at DESC"

        const val SAVE_SQL: String =
            "INSERT INTO safety_spot_fill (type, $COLUMNS) " +
                "VALUES (:type, :scope, :nextPage, :totalPages, :callCount, :receivedCount, :savedCount, :completed, :updatedAt) " +
                "ON CONFLICT (type, scope) DO UPDATE SET next_page = EXCLUDED.next_page, total_pages = EXCLUDED.total_pages, " +
                "call_count = EXCLUDED.call_count, received_count = EXCLUDED.received_count, saved_count = EXCLUDED.saved_count, " +
                "completed = EXCLUDED.completed, updated_at = EXCLUDED.updated_at"
    }
}
