package io.soo.bueongi.core.app

import io.soo.bueongi.core.appinfo.api.controller.AppInfoController
import io.soo.bueongi.core.appinfo.domain.service.AppInfoService
import io.soo.bueongi.core.auth.domain.service.KoreaAccessChecker
import org.junit.jupiter.api.Tag
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest
import org.springframework.context.annotation.Import
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.context.TestPropertySource
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.request.RequestPostProcessor

@Tag("context")
@WebMvcTest(AppInfoController::class)
@AutoConfigureMockMvc(addFilters = false)
@Import(AppInfoControllerTestConfig::class, AppInfoService::class, KoreaAccessChecker::class)
@ActiveProfiles("test")
@TestPropertySource(
    properties = [
        "bueongi.app.min-version=1.1.0",
        "bueongi.app.latest-version=1.4.2",
    ],
)
class AppInfoControllerTest(
    @param:Autowired private val mockMvc: MockMvc,
) {
    @Test
    fun `빌드 정보의 서버 버전을 내려준다`() {
        mockMvc.get("/api/app-info")
            .andExpect {
                status { isOk() }
                content { contentTypeCompatibleWith("application/json") }
                jsonPath("$.serverVersion") { value("1.2.3") }
            }
    }

    @Test
    fun `앱 업데이트 기준 버전을 설정값 그대로 내려준다`() {
        mockMvc.get("/api/app-info")
            .andExpect {
                status { isOk() }
                jsonPath("$.minVersion") { value("1.1.0") }
                jsonPath("$.latestVersion") { value("1.4.2") }
                jsonPath("$.minSupportedAppVersion") { doesNotExist() }
                jsonPath("$.latestAppVersion") { doesNotExist() }
            }
    }

    @Test
    fun `한국 IP 로 접속하면 접속 국가가 KR 이다`() {
        mockMvc.get("/api/app-info") { with(remoteAddress("211.234.0.1")) }
            .andExpect { jsonPath("$.ipCountryCode") { value("KR") } }
    }

    @Test
    fun `사설 주소처럼 나라를 알 수 없는 접속은 접속 국가가 빈 글자다`() {
        mockMvc.get("/api/app-info") { with(remoteAddress("192.168.0.7")) }
            .andExpect { jsonPath("$.ipCountryCode") { value("") } }
    }

    private fun remoteAddress(address: String): RequestPostProcessor {
        return RequestPostProcessor { request ->
            request.remoteAddr = address
            request
        }
    }
}
