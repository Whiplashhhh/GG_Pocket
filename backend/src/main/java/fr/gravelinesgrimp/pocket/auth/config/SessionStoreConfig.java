package fr.gravelinesgrimp.pocket.auth.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.session.config.SessionRepositoryCustomizer;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;

/**
 * Spring Session JDBC reads the sessions of a member ("Mes appareils") with one row per attribute
 * and groups <em>consecutive</em> rows into a session. Its query has no ORDER BY: once PostgreSQL
 * picks a hash join, the rows of two sessions interleave and each session loses attributes (device,
 * browser, platform). Same query, ordered (D-133).
 */
@Configuration(proxyBeanMethods = false)
class SessionStoreConfig {

    static final String LIST_SESSIONS_BY_PRINCIPAL_NAME_QUERY =
            """
            SELECT S.PRIMARY_ID, S.SESSION_ID, S.CREATION_TIME, S.LAST_ACCESS_TIME,\
             S.MAX_INACTIVE_INTERVAL, SA.ATTRIBUTE_NAME, SA.ATTRIBUTE_BYTES
            FROM %TABLE_NAME% S
            LEFT JOIN %TABLE_NAME%_ATTRIBUTES SA ON S.PRIMARY_ID = SA.SESSION_PRIMARY_ID
            WHERE S.PRINCIPAL_NAME = ?
            ORDER BY S.PRIMARY_ID
            """;

    @Bean
    SessionRepositoryCustomizer<JdbcIndexedSessionRepository> orderedSessionsOfAMember() {
        return repository ->
                repository.setListSessionsByPrincipalNameQuery(
                        LIST_SESSIONS_BY_PRINCIPAL_NAME_QUERY);
    }
}
