package io.soo.bueongi.core.admin.safetyspot.domain.csv.parser

import io.soo.bueongi.support.util.CP949
import java.nio.ByteBuffer
import java.nio.charset.CharacterCodingException
import java.nio.charset.CharsetDecoder
import java.nio.charset.CodingErrorAction
import java.util.zip.GZIPInputStream

// CSV 파일의 바이트를 글자로 바꾸는 함수들. 공공데이터 원본은 압축(.gz)으로도 오고, UTF-8 과 CP949 가 섞여 온다.

// 앞 두 바이트가 gzip 표시(1f 8b)면 풀어서 돌려준다.
internal fun unzipIfNeeded(bytes: ByteArray): ByteArray {
    val isGzip: Boolean = bytes.size >= 2 && bytes[0] == 0x1F.toByte() && bytes[1] == 0x8B.toByte()
    if (!isGzip) {
        return bytes
    }
    return GZIPInputStream(bytes.inputStream()).use { it.readBytes() }
}

// UTF-8 로 읽고, UTF-8 로 읽히지 않으면 CP949 로 읽는다.
internal fun toCsvText(bytes: ByteArray): String {
    val csvBytes: ByteArray = unzipIfNeeded(bytes)
    if (startsWithUtf8Mark(csvBytes)) {
        return String(csvBytes, UTF8_MARK_SIZE, csvBytes.size - UTF8_MARK_SIZE, Charsets.UTF_8)
    }
    return try {
        readAsUtf8(csvBytes)
    } catch (_: CharacterCodingException) {
        String(csvBytes, CP949)
    }
}

// 엑셀이 UTF-8 파일 맨 앞에 붙이는 표시(BOM, EF BB BF)다. 글자가 아니라서 떼고 읽는다.
private fun startsWithUtf8Mark(bytes: ByteArray): Boolean {
    return bytes.size >= UTF8_MARK_SIZE &&
        bytes[0] == 0xEF.toByte() &&
        bytes[1] == 0xBB.toByte() &&
        bytes[2] == 0xBF.toByte()
}

// 깨진 글자를 조용히 다른 글자로 바꾸지 않고 예외를 내게 한다 — 그래야 CP949 파일임을 알아챈다.
private fun readAsUtf8(bytes: ByteArray): String {
    val decoder: CharsetDecoder =
        Charsets.UTF_8.newDecoder()
            .onMalformedInput(CodingErrorAction.REPORT)
            .onUnmappableCharacter(CodingErrorAction.REPORT)
    return decoder.decode(ByteBuffer.wrap(bytes)).toString()
}

private const val UTF8_MARK_SIZE: Int = 3
