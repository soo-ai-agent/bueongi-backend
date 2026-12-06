package io.soo.bueongi.core.safetyspot.application.fill

import io.soo.bueongi.core.enums.SafetySpotType
import io.soo.bueongi.core.safetyspot.application.fill.service.SafetySpotFillService
import io.soo.bueongi.core.safetyspot.domain.fill.error.FillFailedException
import io.soo.bueongi.core.safetyspot.domain.fill.error.InvalidMaxCallsException
import io.soo.bueongi.core.safetyspot.domain.fill.model.FillPage
import io.soo.bueongi.core.safetyspot.domain.fill.model.NATIONWIDE
import io.soo.bueongi.core.safetyspot.domain.fill.model.SafetySpotFillResult
import io.soo.bueongi.core.safetyspot.domain.fill.service.SafetySpotFillFinder
import io.soo.bueongi.core.safetyspot.domain.fill.service.SafetySpotFillUpdater
import io.soo.bueongi.core.safetyspot.domain.fill.service.SafetySpotFiller
import io.soo.bueongi.core.safetyspot.domain.police.service.PoliceFiller
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill
import io.soo.bueongi.storage.db.core.safetyspot.postgis.store.SafetySpotFillRepository
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.junit.jupiter.api.Test
import org.mockito.kotlin.any
import org.mockito.kotlin.argumentCaptor
import org.mockito.kotlin.mock
import org.mockito.kotlin.never
import org.mockito.kotlin.times
import org.mockito.kotlin.verify
import org.mockito.kotlin.whenever
import java.time.Clock
import java.time.Instant
import java.time.ZoneOffset

class SafetySpotFillServiceTest {
    private val policeFiller: PoliceFiller = mock()
    private val fills: SafetySpotFillRepository = mock()
    private val now: Instant = Instant.parse("2026-11-28T03:00:00Z")
    private val clock: Clock = Clock.fixed(now, ZoneOffset.UTC)
    private val service: SafetySpotFillService =
        SafetySpotFillService(
            safetySpotFiller = SafetySpotFiller(mock(), policeFiller, mock(), mock()),
            fillFinder = SafetySpotFillFinder(fills, clock),
            fillUpdater = SafetySpotFillUpdater(fills, clock),
        )

    @Test
    fun `정한 횟수만큼만 부르고 다음에 받을 쪽을 남긴다`() {
        whenever(policeFiller.fillPage(any())).thenReturn(FillPage(received = 1000, saved = 900, totalPages = 4, last = false))

        val result: SafetySpotFillResult = service.fill(SafetySpotType.POLICE, NATIONWIDE, maxCalls = 2, restart = false)

        verify(policeFiller).fillPage(1)
        verify(policeFiller).fillPage(2)
        verify(policeFiller, times(2)).fillPage(any())
        assertThat(result.calls).isEqualTo(2)
        assertThat(result.received).isEqualTo(2000)
        assertThat(result.duplicated).isEqualTo(200)
        assertThat(result.fill.nextPage).isEqualTo(3)
        assertThat(result.fill.completed).isFalse()
    }

    @Test
    fun `전에 받은 곳 다음 쪽부터 이어 받는다`() {
        val policeCode: String = SafetySpotType.POLICE.code
        whenever(fills.findByTypeCodeAndScope(policeCode, NATIONWIDE)).thenReturn(policeFillAt(nextPage = 3, completed = false))
        whenever(policeFiller.fillPage(3)).thenReturn(FillPage(received = 10, saved = 10, totalPages = 3, last = true))

        val result: SafetySpotFillResult = service.fill(SafetySpotType.POLICE, NATIONWIDE, maxCalls = 5, restart = false)

        verify(policeFiller, times(1)).fillPage(any())
        assertThat(result.fill.completed).isTrue()
    }

    @Test
    fun `다 받은 범위는 외부 API 를 부르지 않는다`() {
        val policeCode: String = SafetySpotType.POLICE.code
        whenever(fills.findByTypeCodeAndScope(policeCode, NATIONWIDE)).thenReturn(policeFillAt(nextPage = 5, completed = true))

        val result: SafetySpotFillResult = service.fill(SafetySpotType.POLICE, NATIONWIDE, maxCalls = 5, restart = false)

        verify(policeFiller, never()).fillPage(any())
        assertThat(result.calls).isZero()
    }

    @Test
    fun `처음부터 다시 받으면 1쪽부터 부른다`() {
        val policeCode: String = SafetySpotType.POLICE.code
        whenever(fills.findByTypeCodeAndScope(policeCode, NATIONWIDE)).thenReturn(policeFillAt(nextPage = 5, completed = true))
        whenever(policeFiller.fillPage(1)).thenReturn(FillPage(received = 10, saved = 0, totalPages = 4, last = false))

        service.fill(SafetySpotType.POLICE, NATIONWIDE, maxCalls = 1, restart = true)

        verify(policeFiller).fillPage(1)
    }

    @Test
    fun `도중에 실패해도 그 앞까지 받은 위치는 저장돼 있다`() {
        whenever(policeFiller.fillPage(1)).thenReturn(FillPage(received = 1000, saved = 1000, totalPages = 4, last = false))
        whenever(policeFiller.fillPage(2)).thenThrow(FillFailedException(SafetySpotType.POLICE, NATIONWIDE))

        assertThatThrownBy { service.fill(SafetySpotType.POLICE, NATIONWIDE, maxCalls = 3, restart = false) }
            .isInstanceOf(FillFailedException::class.java)

        val saved = argumentCaptor<SafetySpotFill>()
        verify(fills, times(1)).save(saved.capture())
        assertThat(saved.firstValue.nextPage).isEqualTo(2)
        assertThat(saved.firstValue.callCount).isEqualTo(1)
    }

    @Test
    fun `부를 횟수가 범위를 벗어나면 거절한다`() {
        assertThatThrownBy { service.fill(SafetySpotType.POLICE, NATIONWIDE, maxCalls = 0, restart = false) }
            .isInstanceOf(InvalidMaxCallsException::class.java)
    }

    private fun policeFillAt(nextPage: Int, completed: Boolean): SafetySpotFill {
        return SafetySpotFill.start(SafetySpotType.POLICE, NATIONWIDE, now).copy(nextPage = nextPage, completed = completed)
    }
}
