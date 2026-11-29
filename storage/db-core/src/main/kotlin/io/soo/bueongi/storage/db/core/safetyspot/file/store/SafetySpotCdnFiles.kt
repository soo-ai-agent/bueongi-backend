package io.soo.bueongi.storage.db.core.safetyspot.file.store

import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.databind.ObjectMapper
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafePath
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotFreshness
import io.soo.bueongi.storage.db.core.safetyspot.file.model.StoredSafetySpotCollection
import jakarta.annotation.PostConstruct
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import java.io.File
import java.io.IOException

// CDN 디렉터리가 있으면 안심귀갓길(safepath/)과 신선도(manifest.json)를 읽어 메모리에 둔다. 시설은 여기서 읽지 않는다 — DB 에 있다.
// 저장소와 이미지에는 지금 그 디렉터리가 없다(2026-11-27).
@Component
class SafetySpotCdnFiles(
    @param:Value("\${bueongi.facility.data-dir:cdn}") private val configuredDir: String,
    private val objectMapper: ObjectMapper,
) {
    private val log: Logger = LoggerFactory.getLogger(SafetySpotCdnFiles::class.java)

    private var loadedSafePaths: List<SafePath> = emptyList()

    // manifest 가 없으면 신선도를 표기하지 않는다.
    private var loadedFreshness: SafetySpotFreshness? = null

    val safePaths: List<SafePath>
        get() = loadedSafePaths

    val freshness: SafetySpotFreshness?
        get() = loadedFreshness

    @PostConstruct
    fun load() {
        val dir: File? = resolveDataDir()
        if (dir == null) {
            log.info("안심시설 CDN 디렉터리 없음(configured='{}') — 안심귀갓길과 신선도 없이 뜹니다.", configuredDir)
            return
        }
        loadedSafePaths = readSafePaths(dir)
        loadedFreshness = readFreshness(dir)
        log.info("안심시설 CDN 파일 읽음: dir='{}', safepaths={}", dir.path, safePaths.size)
    }

    private fun readSafePaths(dir: File): List<SafePath> {
        val safePathDir: File = File(dir, "safepath")
        if (!safePathDir.isDirectory) {
            return emptyList()
        }
        val paths: ArrayList<SafePath> = ArrayList()
        for (file in safePathDir.listJsonFiles()) {
            val collection: StoredSafetySpotCollection = parseCollection(file) ?: continue
            for (item in collection.items) {
                val path: SafePath = item.toSafePath() ?: continue
                paths.add(path)
            }
        }
        return paths
    }

    private fun readFreshness(dir: File): SafetySpotFreshness? {
        val manifest: File = File(dir, "manifest.json")
        if (!manifest.isFile) {
            return null
        }
        val manifestJson: JsonNode =
            try {
                objectMapper.readTree(manifest)
            } catch (e: IOException) {
                log.warn("manifest.json 파싱 실패(신선도 표기 생략) | 원인={}", e.javaClass.simpleName)
                return null
            }
        val generatedAt: String = manifestJson.path("generatedAt").asText()
        val version: String = manifestJson.path("version").asText()
        if (generatedAt.isBlank() || version.isBlank()) {
            log.warn("manifest.json 에 generatedAt·version 이 없음(신선도 표기 생략)")
            return null
        }
        return SafetySpotFreshness(generatedAt = generatedAt, version = version)
    }

    private fun resolveDataDir(): File? {
        val candidates: List<String> = listOf(configuredDir, "cdn", "../../cdn")
        for (candidate in candidates) {
            val dir: File = File(candidate)
            if (dir.isDirectory) {
                return dir.absoluteFile
            }
        }
        return null
    }

    private fun parseCollection(file: File): StoredSafetySpotCollection? {
        return try {
            objectMapper.readValue(file, StoredSafetySpotCollection::class.java)
        } catch (e: IOException) {
            log.warn("안심시설 파일 파싱 실패(건너뜀): {} | 원인={}", file.path, e.javaClass.simpleName)
            null
        }
    }
}
