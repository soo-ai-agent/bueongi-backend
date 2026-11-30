package io.soo.bueongi.core.admin.safetyspot.domain.csv.model

import io.soo.bueongi.support.util.CP949
import java.nio.ByteBuffer
import java.nio.charset.CharacterCodingException
import java.nio.charset.CharsetDecoder
import java.nio.charset.CodingErrorAction

// CSV 파일 하나를 머리글 줄과 데이터 줄로 나눈 것. 칸이 모두 빈 줄은 뺀다. 시설 종류는 모른다.
data class CsvTable(
    val header: List<String>,
    val rows: List<List<String>>,
) {
    // 후보 머리글을 앞에서부터 찾아 처음 있는 것의 칸 번호를 돌려준다. 하나도 없으면 null 이다.
    // 같은 머리글이 두 번 나오면 앞의 칸을 쓴다.
    fun findColumn(candidates: List<String>): Int? {
        for (candidate in candidates) {
            for (index in header.indices) {
                if (header[index].trim() == candidate) {
                    return index
                }
            }
        }
        return null
    }

    companion object {
        fun read(bytes: ByteArray): CsvTable {
            val text: String = toText(unzipIfNeeded(bytes))
            val rows: ArrayList<List<String>> = ArrayList()
            for (row in splitIntoRows(text)) {
                if (hasText(row)) {
                    rows.add(row)
                }
            }
            if (rows.isEmpty()) {
                return CsvTable(header = emptyList(), rows = emptyList())
            }
            return CsvTable(header = rows.first(), rows = rows.subList(1, rows.size))
        }

        private fun hasText(row: List<String>): Boolean {
            for (cell in row) {
                if (cell.isNotBlank()) {
                    return true
                }
            }
            return false
        }

        // 공공데이터 CSV 는 UTF-8 과 CP949 가 섞여 온다. UTF-8 로 읽히지 않으면 CP949 로 읽는다.
        private fun toText(bytes: ByteArray): String {
            if (startsWithUtf8Mark(bytes)) {
                return String(bytes, UTF8_MARK_SIZE, bytes.size - UTF8_MARK_SIZE, Charsets.UTF_8)
            }
            return try {
                readAsUtf8(bytes)
            } catch (_: CharacterCodingException) {
                String(bytes, CP949)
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

        // 글자를 하나씩 읽어 줄과 칸으로 나눈다. 따옴표 안의 쉼표와 줄바꿈은 칸을 나누지 않는다.
        private fun splitIntoRows(text: String): List<List<String>> {
            val rows: ArrayList<List<String>> = ArrayList()
            var row: ArrayList<String> = ArrayList()
            val cell = StringBuilder()
            var inQuotes: Boolean = false
            var position: Int = 0
            while (position < text.length) {
                val char: Char = text[position]
                val nextChar: Char? = text.getOrNull(position + 1)
                position++

                if (inQuotes) {
                    if (char == '"' && nextChar == '"') {
                        // 따옴표 안에서 따옴표 두 개("")는 따옴표 한 글자다.
                        cell.append('"')
                        position++
                    } else if (char == '"') {
                        inQuotes = false
                    } else {
                        cell.append(char)
                    }
                } else if (char == '"') {
                    inQuotes = true
                } else if (char == ',') {
                    row.add(cell.toString())
                    cell.setLength(0)
                } else if (char == '\n' || char == '\r') {
                    // 줄 끝이 \r\n 이면 빈 줄이 하나 더 생기지만, 빈 줄은 read 가 뺀다.
                    row.add(cell.toString())
                    cell.setLength(0)
                    rows.add(row)
                    row = ArrayList()
                } else {
                    cell.append(char)
                }
            }
            if (cell.isNotEmpty() || row.isNotEmpty()) {
                row.add(cell.toString())
                rows.add(row)
            }
            return rows
        }

        private const val UTF8_MARK_SIZE: Int = 3
    }
}
