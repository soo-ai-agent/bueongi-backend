package io.soo.bueongi.core.admin.safetyspot.domain.csv.parser

// CSV 글자를 줄과 칸으로 나눈다. 글자를 앞에서부터 하나씩 읽는다.
// 따옴표로 감싼 칸 안의 쉼표와 줄바꿈은 칸을 나누지 않고, 그 안의 따옴표 두 개("")는 따옴표 한 글자다.
// 읽는 동안 지금 줄·지금 칸·따옴표 안인지를 기억해야 해서 var 를 쓴다. 한 번 나누고 버린다(split).
class CsvRowSplitter private constructor(
    private val text: String,
) {
    private val rows: ArrayList<List<String>> = ArrayList()
    private var row: ArrayList<String> = ArrayList()
    private val cell: StringBuilder = StringBuilder()
    private var isInQuotes: Boolean = false
    private var position: Int = 0

    private fun splitAll(): List<List<String>> {
        while (position < text.length) {
            val char: Char = text[position]
            position++
            if (isInQuotes) {
                readInQuotes(char)
            } else {
                readOutsideQuotes(char)
            }
        }
        val hasLastRow: Boolean = cell.isNotEmpty() || row.isNotEmpty()
        if (hasLastRow) {
            endRow()
        }
        return rows
    }

    private fun readInQuotes(char: Char) {
        if (char != '"') {
            cell.append(char)
            return
        }
        val isDoubledQuote: Boolean = text.getOrNull(position) == '"'
        if (isDoubledQuote) {
            cell.append('"')
            position++
            return
        }
        isInQuotes = false
    }

    // 줄 끝이 \r\n 이면 빈 줄이 하나 더 생기지만, 빈 줄은 CsvTable 이 뺀다.
    private fun readOutsideQuotes(char: Char) {
        when (char) {
            '"' -> isInQuotes = true
            ',' -> endCell()
            '\n', '\r' -> endRow()
            else -> cell.append(char)
        }
    }

    private fun endCell() {
        row.add(cell.toString())
        cell.setLength(0)
    }

    private fun endRow() {
        endCell()
        rows.add(row)
        row = ArrayList()
    }

    companion object {
        fun split(text: String): List<List<String>> {
            return CsvRowSplitter(text).splitAll()
        }
    }
}
