package io.github.username.stickydesk.repository.sqlite;

import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.transaction.support.TransactionTemplate;

import io.github.username.stickydesk.domain.model.ChecklistItem;
import io.github.username.stickydesk.domain.model.Note;

class SqliteNoteRepositoryTest {
    private SingleConnectionDataSource dataSource;
    private SqliteNoteRepository repository;

    @BeforeEach
    void setUp() {
        dataSource = new SingleConnectionDataSource("jdbc:sqlite::memory:", true);
        new ResourceDatabasePopulator(
                new ClassPathResource("db/migration/V1__initial_schema.sql"),
                new ClassPathResource("db/migration/V2__always_on_top.sql"))
                .execute(dataSource);
        repository = new SqliteNoteRepository(new JdbcTemplate(dataSource));
    }

    @AfterEach
    void tearDown() {
        dataSource.destroy();
    }

    @Test
    void savesUpdatesAndDeletesTextNote() {
        Note note = new Note();
        note.setType("TEXT");
        note.setTitle("Belajar SQL");
        note.setDeadline(LocalDate.of(2026, 12, 24));
        note.setDeadlineTime(LocalTime.of(14, 30));
        note.setAlwaysOnTop(true);

        Note saved = repository.save(note);
        assertNotNull(saved.getId());
        assertNotNull(saved.getCreatedAt());
        assertTrue(saved.isAlwaysOnTop());
        assertEquals(LocalTime.of(14, 30), saved.getDeadlineTime());
        assertEquals(1, repository.findAll().size());

        saved.setTitle("Belajar SQLite");
        assertEquals("Belajar SQLite", repository.update(saved).getTitle());
        assertTrue(repository.softDelete(saved.getId()));
        assertTrue(repository.findAll().isEmpty());
        assertNotNull(repository.findById(saved.getId()).orElseThrow().getDeletedAt());
        assertTrue(repository.restore(saved.getId()));
        assertFalse(repository.restore(saved.getId()));
        assertTrue(repository.deletePermanently(saved.getId()));
        assertTrue(repository.findById(saved.getId()).isEmpty());
    }

    @Test
    void preservesChecklistOrderAndReplacesItemsOnUpdate() {
        ChecklistItem first = new ChecklistItem();
        first.setText("Baca SQL");
        first.setDone(true);
        ChecklistItem second = new ChecklistItem();
        second.setText("Latihan");
        Note note = new Note();
        note.setType("TODO");
        note.setItems(List.of(first, second));

        Note saved = repository.save(note);
        assertEquals("Baca SQL", saved.getItems().get(0).getText());
        assertTrue(saved.getItems().get(0).isDone());
        assertEquals(1, saved.getItems().get(1).getPosition());

        saved.setItems(List.of(saved.getItems().get(1)));
        Note updated = repository.update(saved);
        assertEquals(1, updated.getItems().size());
        assertEquals("Latihan", updated.getItems().get(0).getText());
        assertEquals(0, updated.getItems().get(0).getPosition());
        assertTrue(repository.deletePermanently(updated.getId()));
        assertEquals(0, new JdbcTemplate(dataSource).queryForObject(
                "SELECT COUNT(*) FROM checklist_items", Integer.class));
    }

    @Test
    void rollsBackNoteAndItemsTogetherInTransaction() {
        ChecklistItem first = new ChecklistItem();
        first.setId("duplicate");
        first.setText("Pertama");
        ChecklistItem second = new ChecklistItem();
        second.setId("duplicate");
        second.setText("Kedua");
        Note note = new Note();
        note.setType("TODO");
        note.setItems(List.of(first, second));

        TransactionTemplate transaction = new TransactionTemplate(
                new DataSourceTransactionManager(dataSource));
        assertThrows(RuntimeException.class,
                () -> transaction.execute(status -> repository.save(note)));
        assertTrue(repository.findAll().isEmpty());
    }
}
