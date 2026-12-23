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
        SchemaMigrator.migrate(dataSource,
                read("db/migration/V1__initial_schema.sql"),
                read("db/migration/V2__always_on_top.sql"));
    }

    private String read(String path) throws IOException {
        try (InputStream input = new ClassPathResource(path).getInputStream()) {
            return new String(input.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
