package io.github.username.stickydesk.infrastructure.database;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;

import javax.sql.DataSource;

import org.springframework.beans.factory.InitializingBean;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/** Dijalankan Spring saat startup, sebelum server menerima permintaan. */
@Component
public class DatabaseInitializer implements InitializingBean {

    private final DataSource dataSource;

    public DatabaseInitializer(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void afterPropertiesSet() throws IOException, SQLException {
        try (InputStream input = new ClassPathResource("db/migration/V1__initial_schema.sql")
                .getInputStream()) {
            SchemaMigrator.migrate(dataSource,
                    new String(input.readAllBytes(), StandardCharsets.UTF_8));
        }
    }
}
