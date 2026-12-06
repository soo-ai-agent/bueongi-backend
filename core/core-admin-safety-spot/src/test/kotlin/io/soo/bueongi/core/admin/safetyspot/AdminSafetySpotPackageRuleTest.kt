package io.soo.bueongi.core.admin.safetyspot

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import java.io.File

class AdminSafetySpotPackageRuleTest {
    @Test
    fun `주제와 도구는 정해진 방향으로만 참조한다`() {
        val violations: MutableList<String> = ArrayList()

        for ((packagePath, forbiddenPackages) in FORBIDDEN_IMPORTS) {
            violations.addAll(forbiddenImportsUnder(packagePath, forbiddenPackages))
        }

        assertThat(violations).isEmpty()
    }

    @Test
    fun `domain 은 api 와 application 을 참조하지 않는다`() {
        val violations: List<String> = forbiddenImportsUnder("domain", listOf("api", "application"))

        assertThat(violations).isEmpty()
    }

    @Test
    fun `application 은 api 를 참조하지 않는다`() {
        val violations: List<String> = forbiddenImportsUnder("application", listOf("api"))

        assertThat(violations).isEmpty()
    }

    @Test
    fun `application 의 service 폴더에는 @Service 클래스만 둔다`() {
        val notServices: MutableList<String> = ArrayList()
        var serviceCount: Int = 0

        for (source in sourcesUnder("application")) {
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
    fun `domain 에는 @Service 클래스를 두지 않는다`() {
        val services: MutableList<String> = ArrayList()

        for (source in sourcesUnder("domain")) {
            if (source.readText().contains("\n@Service\n")) {
                services.add(source.name)
            }
        }

        assertThat(services).isEmpty()
    }

    // 폴더가 옮겨져 검사할 소스가 없어지면 검사가 빈 목록을 훑으며 통과하므로, 소스가 있는지부터 확인한다.
    private fun forbiddenImportsUnder(packagePath: String, forbiddenPackages: List<String>): List<String> {
        val sources: List<File> = sourcesUnder(packagePath)
        assertThat(sources).describedAs("$packagePath 아래 소스가 있어야 한다").isNotEmpty()

        val found: MutableList<String> = ArrayList()
        for (source in sources) {
            found.addAll(forbiddenImportsOf(source, forbiddenPackages))
        }
        return found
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

        private val FORBIDDEN_IMPORTS: Map<String, List<String>> =
            mapOf(
                "application/upload" to listOf("application.csvviewer", "application.status", "domain.csvviewer", "domain.status"),
                "application/csvviewer" to listOf("application.upload", "application.status", "domain.upload", "domain.status"),
                "application/status" to
                    listOf("application.upload", "application.csvviewer", "domain.upload", "domain.csvviewer", "domain.csvparser"),
                "domain/csvparser" to listOf("domain.upload", "domain.csvviewer", "domain.status"),
                "domain/csvparser/model" to listOf("domain.csvparser.format", "domain.csvparser.reader"),
                "domain/csvparser/format" to listOf("domain.csvparser.reader"),
                "domain/upload" to listOf("domain.csvviewer", "domain.status"),
                "domain/csvviewer" to listOf("domain.upload", "domain.status"),
                "domain/status" to listOf("domain.upload", "domain.csvviewer", "domain.csvparser"),
            )
    }
}
