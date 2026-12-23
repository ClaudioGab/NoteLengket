package io.github.username.stickydesk.infrastructure.database;

import static org.junit.jupiter.api.Assertions.*;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.sqlite.SQLiteDataSource;

class SchemaMigratorTest {

    private static final String INSERT_NOTE = """
            INSERT INTO notes (id, type, created_at, updated_at)
            VALUES ('n1', 'TEXT', '2026-12-23T10:00', '2026-12-23T10:00')
            """;

    @TempDir
    Path folder;

    private SQLiteDataSource dataSource;
    private String schema;
    private String change;

    @BeforeEach
    void setUp() throws IOException {
        dataSource = new SQLiteDataSource();
        dataSource.setUrl("jdbc:sqlite:" + folder.resolve("test.db") + "?foreign_keys=on");
        schema = read("/db/migration/V1__initial_schema.sql");
        change = read("/db/migration/V2__always_on_top.sql");
    }

    private String read(String path) throws IOException {
        try (InputStream input = getClass().getResourceAsStream(path)) {
            return new String(input.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    @Test
    void createsAllTablesAndRecordsVersion() throws SQLException {
        SchemaMigrator.migrate(dataSource, schema, change);

        assertEquals(2, number("PRAGMA user_version"));
        assertEquals(3, number("SELECT COUNT(*) FROM sqlite_master WHERE type = 'table'"));
        assertEquals(3, number("SELECT COUNT(*) FROM sqlite_master WHERE name LIKE 'idx_%'"));
    }

    @Test
    void restartKeepsExistingData() throws SQLException {
        SchemaMigrator.migrate(dataSource, schema, change);
        run(INSERT_NOTE);

        SchemaMigrator.migrate(dataSource, schema, change);

        assertEquals(1, number("SELECT COUNT(*) FROM notes"));
    }

    @Test
    void adoptsUnversionedDatabaseWithoutLosingData() throws SQLException {
        run(schema);
        run(INSERT_NOTE);

        SchemaMigrator.migrate(dataSource, schema, change);

        assertEquals(2, number("PRAGMA user_version"));
        assertEquals(1, number("SELECT COUNT(*) FROM notes"));
    }

    @Test
    void upgradesVersionOneWithoutLosingData() throws SQLException {
        run(schema);
        run(INSERT_NOTE);
        run("PRAGMA user_version = 1");

        SchemaMigrator.migrate(dataSource, schema, change);

        assertEquals(2, number("PRAGMA user_version"));
        assertEquals(0, number("SELECT always_on_top FROM notes WHERE id = 'n1'"));
    }

    @Test
    void refusesPartialSchema() throws SQLException {
        run("CREATE TABLE notes (id TEXT)");

        assertThrows(IllegalStateException.class,
                () -> SchemaMigrator.migrate(dataSource, schema, change));
        assertEquals(0, number("PRAGMA user_version"));
    }

    @Test
    void refusesNewerDatabase() throws SQLException {
        run("PRAGMA user_version = 3");

        assertThrows(IllegalStateException.class,
                () -> SchemaMigrator.migrate(dataSource, schema, change));
    }

    @Test
    void rollsBackWhenScriptFails() throws SQLException {
        assertThrows(SQLException.class, () -> SchemaMigrator.migrate(dataSource,
                "CREATE TABLE notes (id TEXT); THIS IS NOT SQL;", change));

        assertEquals(0, number("SELECT COUNT(*) FROM sqlite_master"));
        assertEquals(0, number("PRAGMA user_version"));
    }

    @Test
    void enforcesForeignKeysOnEveryNewConnection() throws SQLException {
        SchemaMigrator.migrate(dataSource, schema, change);

        assertEquals(1, number("PRAGMA foreign_keys"));
        assertThrows(SQLException.class, () -> run("""
                INSERT INTO checklist_items (id, note_id, text, position)
                VALUES ('i1', 'tidak-ada', 'x', 0)
                """));
    }

    private void run(String sql) throws SQLException {
        try (Connection connection = dataSource.getConnection();
                Statement statement = connection.createStatement()) {
            statement.executeUpdate(sql);
        }
    }

    private int number(String sql) throws SQLException {
        try (Connection connection = dataSource.getConnection();
                Statement statement = connection.createStatement();
                ResultSet result = statement.executeQuery(sql)) {
            result.next();
            return result.getInt(1);
        }
    }
}
