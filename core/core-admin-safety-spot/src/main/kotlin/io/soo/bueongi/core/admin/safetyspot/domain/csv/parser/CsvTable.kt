package io.soo.bueongi.core.admin.safetyspot.domain.csv.parser

// CSV 파일 하나를 머리글 줄과 데이터 줄로 나눈 것. 칸이 모두 빈 줄은 뺀다. 시설 종류는 모른다.
data class CsvTable(
    val header: List<String>,
    val rows: List<List<String>>,
) {
    // 후보 머리글을 앞에서부터 찾아 처음 있는 것의 칸 번호를 돌려준다. 하나도 없으면 null 이다.
    // 같은 머리글이 두 번 나오면 앞의 칸을 쓴다.
    fun findColumn(candidates: List<String>): Int? {
        for (candidate in candidates) {
            val index: Int? = findHeader(candidate)
            if (index != null) {
                return index
            }
        }
        return null
    }

    private fun findHeader(name: String): Int? {
        for (index in header.indices) {
            if (header[index].trim() == name) {
                return index
            }
        }
        return null
    }

    companion object {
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
