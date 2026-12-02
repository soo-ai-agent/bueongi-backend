package io.soo.bueongi.core.auth.api.controller

import io.soo.bueongi.core.auth.api.response.IdentityResponse
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication
import org.springframework.security.core.Authentication
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@RequestMapping("/api/admin")
class IdentityController {
    @GetMapping("/me")
    fun get(authentication: Authentication): IdentityResponse {
        return IdentityResponse.from(authentication)
    }
}
