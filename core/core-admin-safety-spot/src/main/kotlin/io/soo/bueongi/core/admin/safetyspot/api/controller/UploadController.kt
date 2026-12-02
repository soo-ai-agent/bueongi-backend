package io.soo.bueongi.core.admin.safetyspot.api.controller

import io.soo.bueongi.core.admin.safetyspot.api.response.UploadResponse
import io.soo.bueongi.core.admin.safetyspot.domain.upload.service.UploadService
import io.soo.bueongi.core.enums.SafetySpotType
import org.springframework.http.MediaType
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile

@RestController
class UploadController(
    private val uploadService: UploadService,
) {
    @PostMapping("/api/admin/safety-spot-types/{type}/uploads", consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    fun upload(
        @PathVariable type: SafetySpotType,
        @RequestParam("file") file: MultipartFile,
    ): UploadResponse {
        return uploadService.upload(type, file.bytes)
    }
}
