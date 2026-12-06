package io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.service

import io.soo.bueongi.core.admin.safetyspot.domain.csvviewer.error.SafetySpotCsvFileNotFoundException
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvOrigin
import io.soo.bueongi.storage.db.core.safetyspot.file.store.SafetySpotCsvFileStore
import io.soo.bueongi.storage.db.core.safetyspot.file.store.SafetySpotUploadStore
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.io.TempDir
import java.io.File

class CsvFileFinderTest {
    @Test
    fun `목록에 없는 파일이면 SafetySpotCsvFileNotFoundException`(
        @TempDir tmp: File,
    ) {
        assertThatThrownBy { finder(tmp).get(SafetySpotCsvOrigin.UPLOAD, "none.csv") }
            .isInstanceOf(SafetySpotCsvFileNotFoundException::class.java)
    }

    @Test
    fun `목록에 없는 이름은 경로처럼 보여도 열지 않는다`(
        @TempDir tmp: File,
    ) {
        val uploadStore = SafetySpotUploadStore(File(tmp, "uploads").path)
        uploadStore.saveOriginal(SafetySpotType.CCTV, "위도,경도\n37.5,127.0\n".toByteArray())

        assertThatThrownBy { finder(tmp, uploadStore).get(SafetySpotCsvOrigin.UPLOAD, "../uploads/cctv.csv") }
            .isInstanceOf(SafetySpotCsvFileNotFoundException::class.java)
    }

    private fun finder(
        tmp: File,
        uploadStore: SafetySpotUploadStore = SafetySpotUploadStore(File(tmp, "uploads").path),
    ): CsvFileFinder {
        val fileStore = SafetySpotCsvFileStore(uploadStore, File(tmp, "none").path)
        return CsvFileFinder(fileStore)
    }
}
