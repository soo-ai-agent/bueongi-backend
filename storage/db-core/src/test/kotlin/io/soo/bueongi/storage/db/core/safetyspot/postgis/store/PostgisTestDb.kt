package io.soo.bueongi.storage.db.core.safetyspot.postgis.store

import io.soo.bueongi.storage.db.core.safetyspot.common.model.SafetySpotPoint
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotFill
import io.soo.bueongi.storage.db.core.safetyspot.postgis.model.SafetySpotUploadRecord
import jakarta.persistence.EntityManager
import jakarta.persistence.EntityManagerFactory
import org.flywaydb.core.Flyway
import org.hibernate.boot.model.naming.CamelCaseToUnderscoresNamingStrategy
import org.junit.jupiter.api.Assumptions.assumeTrue
import org.springframework.data.jpa.repository.support.JpaRepositoryFactory
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate
import org.springframework.jdbc.datasource.DriverManagerDataSource
import org.springframework.orm.jpa.JpaTransactionManager
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean
import org.springframework.orm.jpa.SharedEntityManagerCreator
import org.springframework.orm.jpa.persistenceunit.PersistenceManagedTypes
import org.springframework.orm.jpa.vendor.HibernateJpaVendorAdapter
import org.springframework.transaction.support.TransactionTemplate
import java.sql.DriverManager
import java.sql.SQLException

// 실제 PostGIS 에 대고 도는 저장소 테스트의 준비물. 스프링 부트가 해 주는 배선(Flyway, JPA, 트랜잭션)을 손으로 한다.
// 접속할 DB 는 BUEONGI_DB_URL·USERNAME·PASSWORD 로 받고, 닿지 않으면 테스트를 건너뛴다.
class PostgisTestDb {
    val jdbc: NamedParameterJdbcTemplate
    val transactions: TransactionTemplate
    val entityManager: EntityManager

    init {
        val url: String = System.getenv("BUEONGI_DB_URL") ?: "jdbc:postgresql://localhost:5432/bueongi"
        val username: String = System.getenv("BUEONGI_DB_USERNAME") ?: "bueongi"
        val password: String = System.getenv("BUEONGI_DB_PASSWORD") ?: "bueongi"
        assumeTrue(canConnect(url, username, password), "PostGIS 에 닿지 않아 건너뜀: $url")

        val dataSource = DriverManagerDataSource(url, username, password)
        Flyway.configure().dataSource(dataSource).outOfOrder(true).load().migrate()
        jdbc = NamedParameterJdbcTemplate(dataSource)

        val factoryBean = LocalContainerEntityManagerFactoryBean()
        factoryBean.dataSource = dataSource
        // 패키지를 훑게 하면 테스트 클래스패스에 두 번 실린 main 출력에서 변환기가 두 번 잡힌다.
        val managedClassNames: List<String> =
            listOf(
                SafetySpotPoint::class.java.name,
                SafetySpotUploadRecord::class.java.name,
                SafetySpotFill::class.java.name,
                SafetySpotTypeConverter::class.java.name,
                SafetySpotOriginConverter::class.java.name,
            )
        factoryBean.setManagedTypes(PersistenceManagedTypes.of(managedClassNames, emptyList()))
        factoryBean.jpaVendorAdapter = HibernateJpaVendorAdapter()
        // 스프링 부트의 기본값과 같게 — regionCode 를 region_code 칸으로 읽는다.
        // 묶어 넣기는 운영 설정(db-core.yml)과 같게 1,000행씩.
        factoryBean.setJpaPropertyMap(
            mapOf(
                "hibernate.physical_naming_strategy" to CamelCaseToUnderscoresNamingStrategy::class.java.name,
                "hibernate.jdbc.batch_size" to "1000",
            ),
        )
        factoryBean.afterPropertiesSet()
        val entityManagerFactory: EntityManagerFactory = checkNotNull(factoryBean.`object`)
        transactions = TransactionTemplate(JpaTransactionManager(entityManagerFactory))
        entityManager = SharedEntityManagerCreator.createSharedEntityManager(entityManagerFactory)
    }

    fun <T> repository(type: Class<T>): T {
        return JpaRepositoryFactory(entityManager).getRepository(type)
    }

    private fun canConnect(url: String, username: String, password: String): Boolean {
        return try {
            DriverManager.getConnection(url, username, password).use { true }
        } catch (e: SQLException) {
            false
        }
    }
}
