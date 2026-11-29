package io.soo.bueongi.core.app

import io.soo.bueongi.core.admin.safetyspot.domain.csv.service.SafetySpotCsvReader
import io.soo.bueongi.core.admin.safetyspot.domain.csv.service.SafetySpotUploadService
import io.soo.bueongi.storage.db.core.safetyspot.common.store.FakeSafetySpotSource
import io.soo.bueongi.storage.db.core.safetyspot.common.store.FakeSafetySpotWriter
import io.soo.bueongi.storage.db.core.safetyspot.common.store.RegionCodeFinder
import io.soo.bueongi.storage.db.core.safetyspot.file.store.SafetySpotUploadStore
import io.soo.bueongi.storage.db.core.safetyspot.memory.store.SafetySpotRefreshStatusStore
import org.springframework.boot.test.context.TestConfiguration
import org.springframework.context.annotation.Bean
import java.nio.file.Files

@TestConfiguration
class SafetySpotUploadControllerTestConfig {
    @Bean
    fun safetySpotUploadService(): SafetySpotUploadService {
        val dir: String = Files.createTempDirectory("fac-upload-controller-test").toFile().absolutePath
        return SafetySpotUploadService(
            reader = SafetySpotCsvReader(),
            uploadStore = SafetySpotUploadStore(dir),
            safetySpotWriter = FakeSafetySpotWriter(),
            refreshStatusStore = SafetySpotRefreshStatusStore(),
            regionCodeFinder = RegionCodeFinder(FakeSafetySpotSource()),
        )
    }
}
