package io.soo.bueongi.core.share

import io.soo.bueongi.core.share.api.response.LocationView
import io.soo.bueongi.core.share.domain.error.ShareSessionNotFoundException
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

class ShareServiceEndTest : ShareServiceTestSupport() {
    @Test
    fun `올바른 secret 으로 end 하면 이후 조회는 expired`() {
        val s = service.create(null)
        service.updateLocation(s.token, s.ownerSecret, report())
        service.end(s.token, s.ownerSecret)
        assertTrue(LocationView.from(service.getLocation(s.token)).expired)
    }

    @Test
    fun `잘못된 secret 으로 end 는 404 이고 공유는 유지된다(임의 종료 차단)`() {
        val s = service.create(null)
        service.updateLocation(s.token, s.ownerSecret, report(37.1, 127.1))
        assertThrows(ShareSessionNotFoundException::class.java) {
            service.end(s.token, "wrong")
        }
        assertEquals(37.1, LocationView.from(service.getLocation(s.token)).lat)
    }

    @Test
    fun `없는 token end 는 멱등(no-op)`() {
        service.end("nonexistent", "x")

        assertTrue(LocationView.from(service.getLocation("nonexistent")).expired)
    }
}
