package io.soo.bueongi.core.admin.safetyspot.application.upload.service

import io.soo.bueongi.core.admin.safetyspot.domain.csvparser.model.SafetySpotCsvCoordSystem
import io.soo.bueongi.core.admin.safetyspot.domain.upload.error.EmptySafetySpotUploadException
import io.soo.bueongi.core.admin.safetyspot.domain.upload.service.UploadAppender
import io.soo.bueongi.core.admin.safetyspot.domain.upload.service.UploadCsvReader
import io.soo.bueongi.core.admin.safetyspot.domain.upload.service.UploadRegionCodeFiller
import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.common.store.FakeSafetySpotSource
import io.soo.bueongi.storage.db.core.safetyspot.common.store.FakeSafetySpotWriter
import io.soo.bueongi.storage.db.core.safetyspot.common.store.RegionCodeFinder
import io.soo.bueongi.storage.db.core.safetyspot.common.store.SafetySpotWriter
import io.soo.bueongi.storage.db.core.safetyspot.file.store.SafetySpotUploadStore
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.io.TempDir
import java.io.File
import java.nio.file.Path

class UploadServiceTest {
    private fun service(tmp: Path, safetySpotWriter: SafetySpotWriter) =
        UploadService(
            uploadCsvReader = UploadCsvReader(),
            uploadRegionCodeFiller = UploadRegionCodeFiller(RegionCodeFinder(FakeSafetySpotSource())),
            uploadAppender = UploadAppender(SafetySpotUploadStore(tmp.toFile().absolutePath), safetySpotWriter),
        )

    @Test
    fun `업로드는 원본 보관 + 저장소 교체를 하고 집계를 반환한다`(
        @TempDir tmp: Path,
    ) {
        val safetySpotWriter = FakeSafetySpotWriter()
        val csv =
            """
            위도,경도,관리기관명,소재지지번주소,설치목적구분,카메라대수
            37.5,127.0,종로구청,서울 종로구 1,생활방범,4
            37.51,127.01,중구청,서울 중구 2,다목적,2
            37.52,127.02,교통과,서울 3,교통단속,1
            """.trimIndent()

        val result = service(tmp, safetySpotWriter).upload(SafetySpotType.CCTV, csv.toByteArray())

        assertThat(result.type).isEqualTo(SafetySpotType.CCTV)
        assertThat(result.coordSystem).isEqualTo(SafetySpotCsvCoordSystem.WGS84)
        assertThat(result.received).isEqualTo(3)
        assertThat(result.saved).isEqualTo(2)
        assertThat(result.skipped).isEqualTo(1)

        assertThat(File(tmp.toFile(), "originals/cctv.csv")).exists()
        assertThat(safetySpotWriter.lastType).isEqualTo(SafetySpotType.CCTV)
        assertThat(safetySpotWriter.lastPoints).hasSize(2)
    }

    @Test
    fun `업로드는 올린 CSV 원본을 그대로 보관한다`(
        @TempDir tmp: Path,
    ) {
        val csv = "위도,경도,관리기관명,설치목적구분\n37.5,127.0,종로구청,생활방범\n"

        service(tmp, FakeSafetySpotWriter()).upload(SafetySpotType.CCTV, csv.toByteArray())

        assertThat(File(tmp.toFile(), "originals/cctv.csv")).hasContent(csv)
    }

    @Test
    fun `유효 0건이면 교체하지 않고 EmptySafetySpotUploadException`(
        @TempDir tmp: Path,
    ) {
        val safetySpotWriter = FakeSafetySpotWriter()
        val csv =
            """
            관서명,소재지도로명주소,전화번호
            종로파출소,서울 종로구 대로 8,02-100
            """.trimIndent()

        assertThatThrownBy {
            service(tmp, safetySpotWriter).upload(SafetySpotType.POLICE, csv.toByteArray())
        }
            .isInstanceOf(EmptySafetySpotUploadException::class.java)

        assertThat(safetySpotWriter.lastPoints).isNull()
        assertThat(File(tmp.toFile(), "police.json")).doesNotExist()
    }

    @Test
    fun `DB 교체가 실패하면 원본 파일을 남기지 않는다`(
        @TempDir tmp: Path,
    ) {
        val csv = "위도,경도,관리기관명,설치목적구분\n37.5,127.0,종로구청,생활방범\n"

        assertThatThrownBy {
            service(tmp, FailingSafetySpotWriter()).upload(SafetySpotType.CCTV, csv.toByteArray())
        }
            .isInstanceOf(IllegalStateException::class.java)

        assertThat(File(tmp.toFile(), "originals/cctv.csv")).doesNotExist()
    }

    private class FailingSafetySpotWriter : SafetySpotWriter {
        override fun replaceUpload(type: SafetySpotType, points: List<SafetySpotPoint>) {
            throw IllegalStateException("DB 교체 실패")
        }

        override fun appendNew(type: SafetySpotType, scope: String, points: List<SafetySpotPoint>): Int {
            return 0
        }
    }
}
