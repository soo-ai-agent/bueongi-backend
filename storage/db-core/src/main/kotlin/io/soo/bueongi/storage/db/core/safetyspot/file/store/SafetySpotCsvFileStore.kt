package io.soo.bueongi.storage.db.core.safetyspot.file.store

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvFile
import io.soo.bueongi.storage.db.core.safetyspot.file.model.SafetySpotCsvOrigin
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import java.io.File

// 관리자 CSV 보기 화면에 보여 줄 CSV 파일 목록과 내용. 서버는 이 파일들을 DB 에 넣지 않는다(넣기는 관리자 업로드).
// 원본은 `{sourceDir}/{종류 폴더}/*.csv(.gz)`(data/source/README.md), 업로드 원본은 SafetySpotUploadStore 가 갖는다.
@Component
class SafetySpotCsvFileStore(
    private val uploadStore: SafetySpotUploadStore,
    @param:Value("\${bueongi.facility.source-dir:data/source}") private val sourceDir: String,
) {
    fun list(): List<SafetySpotCsvFile> {
        val files: ArrayList<SafetySpotCsvFile> = ArrayList()
        for ((folder, type) in SOURCE_FOLDERS) {
            val dir: File = File(sourceDir, folder)
            for (file in dir.listCsvFiles()) {
                files.add(toSourceFile(file, type))
            }
        }
        for (file in uploadStore.listOriginals()) {
            val code: String = file.name.removeSuffix(".csv")
            val type: SafetySpotType? = SafetySpotType.ofCode(code)
            if (type == null) {
                continue
            }
            files.add(toUploadFile(file, type))
        }
        return files
    }

    // 목록에 있는 파일만 돌려준다. 요청 값으로 경로를 만들지 않아야 폴더 밖 파일(../ 등)을 열 수 없다.
    fun find(origin: SafetySpotCsvOrigin, name: String): SafetySpotCsvFile? {
        for (file in list()) {
            if (file.isSame(origin, name)) {
                return file
            }
        }
        return null
    }

    fun read(file: SafetySpotCsvFile): ByteArray {
        return file.file.readBytes()
    }

    private fun toSourceFile(file: File, type: SafetySpotType): SafetySpotCsvFile {
        return SafetySpotCsvFile(
            origin = SafetySpotCsvOrigin.SOURCE,
            type = type,
            name = file.name,
            sizeBytes = file.length(),
            modifiedAtMs = file.lastModified(),
            isReadByServer = false,
            isReplacedByUpload = uploadStore.hasUpload(type),
            file = file,
        )
    }

    private fun toUploadFile(file: File, type: SafetySpotType): SafetySpotCsvFile {
        return SafetySpotCsvFile(
            origin = SafetySpotCsvOrigin.UPLOAD,
            type = type,
            name = file.name,
            sizeBytes = file.length(),
            modifiedAtMs = file.lastModified(),
            isReadByServer = true,
            isReplacedByUpload = false,
            file = file,
        )
    }

    private companion object {
        // data/source 아래 폴더 이름과 그 폴더의 CSV 를 읽을 시설 종류.
        val SOURCE_FOLDERS: Map<String, SafetySpotType> =
            linkedMapOf(
                "cctv" to SafetySpotType.CCTV,
                "bell" to SafetySpotType.BELL,
                "lamp" to SafetySpotType.SECURITY_LAMP,
                "street-lamp" to SafetySpotType.STREET_LAMP,
                "police" to SafetySpotType.POLICE,
            )
    }
}
