package io.github.username.stickydesk.infrastructure.database;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

import javax.sql.DataSource;

/**
 * Menyiapkan skema database satu kali dan mencatat versinya di PRAGMA user_version.
 * Kelas ini tidak pernah menghapus tabel atau data.
 */
public final class SchemaMigrator {

    static final int CURRENT_VERSION = 2;

    private SchemaMigrator() {
    }

    public static void migrate(DataSource dataSource, String initialSchema,
            String alwaysOnTopChange) throws SQLException {
        try (Connection connection = dataSource.getConnection()) {
            int version = readInt(connection, "PRAGMA user_version");
            if (version > CURRENT_VERSION) {
                throw new IllegalStateException("Database dibuat oleh versi aplikasi yang lebih baru: "
                        + version);
            }
            if (version == CURRENT_VERSION) {
                return;
            }
            int tables = countCoreTables(connection);
            if (version == 0 && tables != 0 && tables != 3) {
                throw new IllegalStateException(
                        "Skema database tidak lengkap. Database tidak diubah; periksa secara manual.");
            }
            // Perubahan skema dan nomor versi disimpan bersama, atau dibatalkan bersama.
            boolean autoCommit = connection.getAutoCommit();
            connection.setAutoCommit(false);
            try (Statement statement = connection.createStatement()) {
                // Tiga tabel sudah ada (skema dijalankan manual): cukup catat versinya.
                if (version == 0 && tables == 0) {
                    statement.executeUpdate(initialSchema);
                }
                statement.executeUpdate(alwaysOnTopChange);
                statement.executeUpdate("PRAGMA user_version = " + CURRENT_VERSION);
                connection.commit();
            } catch (SQLException | RuntimeException error) {
                connection.rollback();
                throw error;
            } finally {
                connection.setAutoCommit(autoCommit);
            }
        }
    }

    private static int countCoreTables(Connection connection) throws SQLException {
        return readInt(connection, """
                SELECT COUNT(*) FROM sqlite_master
                WHERE type = 'table' AND name IN ('notes', 'checklist_items', 'calendar_events')
                """);
    }

    private static int readInt(Connection connection, String sql) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(sql);
                ResultSet result = statement.executeQuery()) {
            result.next();
            return result.getInt(1);
        }
    }
}
