package io.github.username.stickydesk.service;

import static org.junit.jupiter.api.Assertions.*;

import java.util.NoSuchElementException;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

import io.github.username.stickydesk.domain.model.ChecklistItem;
import io.github.username.stickydesk.domain.model.Note;
import io.github.username.stickydesk.repository.sqlite.SqliteNoteRepository;

class NoteServiceTest {
    private SingleConnectionDataSource dataSource;
    private NoteService service;

    @BeforeEach
    void setUp() {
        dataSource = new SingleConnectionDataSource("jdbc:sqlite::memory:", true);
        new ResourceDatabasePopulator(
                new ClassPathResource("db/migration/V1__initial_schema.sql"),
                new ClassPathResource("db/migration/V2__always_on_top.sql"))
                .execute(dataSource);
        service = new NoteService(new SqliteNoteRepository(new JdbcTemplate(dataSource)));
    }

    @AfterEach
    void tearDown() {
        dataSource.destroy();
    }

    @Test
    void completionFollowsChecklistChanges() {
        Note saved = service.createNote(todo(false, false));
        assertFalse(saved.isCompleted());

        saved.getItems().forEach(item -> item.setDone(true));
        saved = service.updateNote(saved);
        assertTrue(saved.isCompleted());

        saved.getItems().get(0).setDone(false);
        assertFalse(service.updateNote(saved).isCompleted());
    }

    @Test
    void manualCompletionIsKeptWhenChecklistIsUnchanged() {
        Note saved = service.createNote(todo(false, false));
        saved.setCompleted(true);
        saved.setTitle("Judul baru");

        assertTrue(service.updateNote(saved).isCompleted());
    }

    @Test
    void deletedNotesCanBeListedRestoredAndRemoved() {
        String id = service.createNote(todo(true)).getId();
        assertThrows(IllegalArgumentException.class, () -> service.deletePermanently(id));

        service.deleteNote(id);
        assertEquals(1, service.getDeletedNotes().size());
        assertNull(service.restoreNote(id).getDeletedAt());

        service.deleteNote(id);
        service.deletePermanently(id);
        assertThrows(NoSuchElementException.class, () -> service.getNoteById(id));
        assertThrows(NoSuchElementException.class, () -> service.deleteNote(id));
    }

    private Note todo(boolean... done) {
        Note note = new Note();
        note.setType("TODO");
        note.setItems(java.util.stream.IntStream.range(0, done.length).mapToObj(index -> {
            ChecklistItem item = new ChecklistItem();
            item.setText("Item " + index);
            item.setDone(done[index]);
            return item;
        }).toList());
        return note;
    }
}
