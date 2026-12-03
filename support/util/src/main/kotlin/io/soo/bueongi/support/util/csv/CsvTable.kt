package io.soo.bueongi.support.util.csv

// CSV 파일 하나를 머리글 줄과 데이터 줄로 나눈 것. 칸이 모두 빈 줄은 뺀다. 시설 종류는 모른다.
data class CsvTable(
    val header: List<String>,
    val rows: List<List<String>>,
) {
    // 같은 머리글이 두 번 나오면 앞의 칸을 쓴다.
    private val indexByHeader: Map<String, Int> = indexHeaders(header)

    fun hasColumn(candidates: List<String>): Boolean {
        return findColumn(candidates) != null
    }

    // 후보 머리글 중 처음 있는 칸의 글자를 앞뒤 공백 없이 돌려준다.
    // 그 머리글이 없거나, 줄이 짧아 칸이 없거나, 칸이 비면 null 이다.
    fun text(row: List<String>, candidates: List<String>): String? {
        val index: Int? = findColumn(candidates)
        if (index == null || index >= row.size) {
            return null
        }
        val trimmed: String = row[index].trim()
        if (trimmed.isEmpty()) {
            return null
        }
        return trimmed
    }

    private fun findColumn(candidates: List<String>): Int? {
        for (candidate in candidates) {
            val index: Int? = indexByHeader[candidate]
            if (index != null) {
                return index
            }
        }
        return null
    }

    companion object {
        private fun indexHeaders(header: List<String>): Map<String, Int> {
            val indexByHeader: HashMap<String, Int> = HashMap()
            for (index in header.indices) {
                val name: String = header[index].trim()
                if (!indexByHeader.containsKey(name)) {
                    indexByHeader[name] = index
                }
            }
            return indexByHeader
        }

        fun read(bytes: ByteArray): CsvTable {
            val text: String = toCsvText(bytes)
            val allRows: List<List<String>> = CsvRowSplitter.split(text)
            val rows: List<List<String>> = withoutBlankRows(allRows)
            if (rows.isEmpty()) {
                return CsvTable(header = emptyList(), rows = emptyList())
            }
            return CsvTable(header = rows.first(), rows = rows.subList(1, rows.size))
        }

        private fun withoutBlankRows(rows: List<List<String>>): List<List<String>> {
            val filled: ArrayList<List<String>> = ArrayList()
            for (row in rows) {
                if (!isBlank(row)) {
                    filled.add(row)
                }
            }
            return filled
        }

        private fun isBlank(row: List<String>): Boolean {
            for (cell in row) {
                if (cell.isNotBlank()) {
                    return false
                }
            }
            return true
        }
    }
}
