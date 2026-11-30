plugins {
    id("java-test-fixtures")
    kotlin("plugin.jpa")
}

dependencies {
    implementation(project(":core:core-enum"))
    implementation(project(":support:util"))
    implementation("org.springframework:spring-context")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    // core 가 JpaRepository 를 직접 쓴다(Store 래퍼를 두지 않는다).
    api("org.springframework.data:spring-data-jpa")
    implementation("org.flywaydb:flyway-core")
    implementation("org.slf4j:slf4j-api")
    implementation("jakarta.annotation:jakarta.annotation-api")
    runtimeOnly("org.flywaydb:flyway-database-postgresql")
    runtimeOnly("org.postgresql:postgresql")

    testFixturesImplementation(project(":support:util"))
    testImplementation("org.assertj:assertj-core")
    testImplementation("org.postgresql:postgresql")
    testImplementation("org.flywaydb:flyway-database-postgresql")
}
