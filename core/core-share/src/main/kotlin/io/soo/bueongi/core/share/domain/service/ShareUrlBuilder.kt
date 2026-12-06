package io.soo.bueongi.core.share.domain.service

import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component

@Component
class ShareUrlBuilder(
    @param:Value("\${bueongi.share.base-url}") private val baseUrl: String,
) {
    fun build(token: String): String {
        return "${baseUrl.trimEnd('/')}/share/$token"
    }
}
