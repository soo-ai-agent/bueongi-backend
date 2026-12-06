plugins {
    id("java-test-fixtures")
}

dependencies {
    implementation(project(":core:core-enum"))
    implementation(project(":core:core-common"))
    implementation(project(":storage:redis-core"))
    testImplementation(testFixtures(project(":storage:redis-core")))
    // 테스트 픽스처(shareServiceOf)가 ShareSessionStore 를 받는다.
    testFixturesImplementation(project(":storage:redis-core"))
    // SharePolicy 의 좌표 거리 계산(GeoPoint)이 쓴다 — core-common 전이에 기대지 않고 명시한다.
    implementation(project(":storage:db-core"))
    implementation(project(":support:logging"))

    implementation("org.springframework.boot:spring-boot-starter-web")
    implementation("org.springframework.boot:spring-boot-starter-validation")
}
