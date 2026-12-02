package io.soo.bueongi.core.admin.safetyspot

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import java.io.File

class AdminSafetySpotPackageRuleTest {
    @Test
    fun `패키지는 정해진 방향으로만 참조한다`() {
        val violations: MutableList<String> = ArrayList()

        for ((packagePath, forbiddenPackages) in FORBIDDEN_IMPORTS) {
            val sources: List<File> = sourcesUnder(packagePath)
            assertThat(sources).describedAs("$packagePath 아래 소스가 있어야 한다").isNotEmpty()
            for (source in sources) {
                violations.addAll(forbiddenImportsOf(source, forbiddenPackages))
            }
        }

        assertThat(violations).isEmpty()
    }

    @Test
    fun `service 폴더에는 @Service 클래스만 둔다`() {
        val notServices: MutableList<String> = ArrayList()
        var serviceCount: Int = 0

        for (source in sourcesUnder("domain")) {
            if (source.parentFile.name != "service") {
                continue
            }
            serviceCount++
            if (!source.readText().contains("\n@Service\n")) {
                notServices.add(source.name)
            }
        }

        assertThat(serviceCount).isGreaterThan(0)
        assertThat(notServices).isEmpty()
    }

    @Test
    fun `응답 DTO 는 service 폴더만 안다`() {
        val violations: MutableList<String> = ArrayList()

        for (source in sourcesUnder("domain")) {
            if (source.parentFile.name != "service") {
                violations.addAll(forbiddenImportsOf(source, listOf("api")))
            }
        }

        assertThat(violations).isEmpty()
    }

    private fun forbiddenImportsOf(source: File, forbiddenPackages: List<String>): List<String> {
        val found: MutableList<String> = ArrayList()
        for (line in source.readLines()) {
            if (!line.startsWith("import $ROOT_PACKAGE.")) {
                continue
            }
            for (forbidden in forbiddenPackages) {
                if (line.startsWith("import $ROOT_PACKAGE.$forbidden.")) {
                    found.add("${source.name}: ${line.trim()}")
                }
            }
        }
        return found
    }

    private fun sourcesUnder(packagePath: String): List<File> {
        val found: MutableList<File> = ArrayList()
        for (file in File(MAIN_SOURCE_ROOT, packagePath).walkTopDown()) {
            if (file.isFile && file.extension == "kt") {
                found.add(file)
            }
        }
        return found
    }

    companion object {
        private const val ROOT_PACKAGE: String = "io.soo.bueongi.core.admin.safetyspot"
        private const val MAIN_SOURCE_ROOT: String = "src/main/kotlin/io/soo/bueongi/core/admin/safetyspot"

        // 왼쪽 폴더의 코드는 오른쪽 패키지를 import 하지 않는다.
        private val FORBIDDEN_IMPORTS: Map<String, List<String>> =
            mapOf(
                "domain/csv" to listOf("domain.upload", "domain.csvfile", "domain.status"),
                "domain/csv/parser" to listOf("domain.csv.model", "domain.csv.format", "domain.csv.reader"),
                "domain/csv/model" to listOf("domain.csv.parser", "domain.csv.format", "domain.csv.reader"),
                "domain/csv/format" to listOf("domain.csv.reader"),
                "domain/upload" to listOf("domain.csvfile", "domain.status"),
                "domain/csvfile" to listOf("domain.upload", "domain.status"),
                "domain/status" to listOf("domain.upload", "domain.csvfile", "domain.csv"),
            )
    }
}
