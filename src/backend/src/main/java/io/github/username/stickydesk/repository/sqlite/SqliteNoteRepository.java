package io.github.username.stickydesk.repository.sqlite;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import io.github.username.stickydesk.domain.model.ChecklistItem;
import io.github.username.stickydesk.domain.model.Note;
import io.github.username.stickydesk.repository.NoteRepository;

@Repository
public class SqliteNoteRepository implements NoteRepository {

    private static final String SELECT_NOTE = """
            SELECT id, title, content, type, color, completed, deadline,
                   deadline_time, created_at, updated_at, deleted_at, always_on_top
            FROM notes
            """;

    private final JdbcTemplate jdbc;

    public SqliteNoteRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Note> findAll() {
        List<Note> notes = jdbc.query(
                SELECT_NOTE + " WHERE deleted_at IS NULL ORDER BY created_at DESC, id",
                this::mapNote);
        notes.forEach(this::loadItems);
        return notes;
    }

    @Override
    public List<Note> findDeleted() {
        List<Note> notes = jdbc.query(
                SELECT_NOTE + " WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC, id",
                this::mapNote);
        notes.forEach(this::loadItems);
        return notes;
    }

    @Override
    public Optional<Note> findById(String id) {
        Optional<Note> note = jdbc.query(
                SELECT_NOTE + " WHERE id = ?", this::mapNote, id)
                .stream().findFirst();
        note.ifPresent(this::loadItems);
        return note;
    }

    @Override
    @Transactional
    public Note save(Note note) {
        prepareNote(note);
        if (note.getId() == null || note.getId().isBlank()) {
            note.setId(UUID.randomUUID().toString());
        }
        LocalDateTime now = LocalDateTime.now();
        note.setCreatedAt(now);
        note.setUpdatedAt(now);
        note.setDeletedAt(null);
        jdbc.update("""
                INSERT INTO notes
                    (id, title, content, type, color, completed, deadline,
                     deadline_time, created_at, updated_at, deleted_at, always_on_top)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
                """,
                note.getId(), note.getTitle(), note.getContent(), note.getType(),
                note.getColor(), note.isCompleted() ? 1 : 0,
                dateText(note.getDeadline()), timeText(note.getDeadlineTime()),
                now.toString(), now.toString(), note.isAlwaysOnTop() ? 1 : 0);
        saveItems(note);
        return findById(note.getId()).orElseThrow();
    }

    @Override
    @Transactional
    public Note update(Note note) {
        prepareNote(note);
        if (note.getId() == null || note.getId().isBlank()) {
            throw new IllegalArgumentException("Note ID is required");
        }
        int changed = jdbc.update("""
                UPDATE notes
                SET title = ?, content = ?, type = ?, color = ?, completed = ?,
                    deadline = ?, deadline_time = ?, updated_at = ?, always_on_top = ?
                WHERE id = ? AND deleted_at IS NULL
                """,
                note.getTitle(), note.getContent(), note.getType(), note.getColor(),
                note.isCompleted() ? 1 : 0, dateText(note.getDeadline()),
                timeText(note.getDeadlineTime()), LocalDateTime.now().toString(),
                note.isAlwaysOnTop() ? 1 : 0, note.getId());
        if (changed == 0) {
            throw new NoSuchElementException("Active note not found: " + note.getId());
        }
        jdbc.update("DELETE FROM checklist_items WHERE note_id = ?", note.getId());
        saveItems(note);
        return findById(note.getId()).orElseThrow();
    }

    @Override
    public boolean softDelete(String id) {
        String now = LocalDateTime.now().toString();
        return jdbc.update("""
                UPDATE notes SET deleted_at = ?, updated_at = ?
                WHERE id = ? AND deleted_at IS NULL
                """, now, now, id) > 0;
    }

    @Override
    public boolean restore(String id) {
        return jdbc.update("""
                UPDATE notes SET deleted_at = NULL, updated_at = ?
                WHERE id = ? AND deleted_at IS NOT NULL
                """, LocalDateTime.now().toString(), id) > 0;
    }

    @Override
    @Transactional
    public boolean deletePermanently(String id) {
        jdbc.update("DELETE FROM checklist_items WHERE note_id = ?", id);
        return jdbc.update("DELETE FROM notes WHERE id = ?", id) > 0;
    }

    private void prepareNote(Note note) {
        Objects.requireNonNull(note, "note");
        String type = note.getType() == null
                ? "TEXT" : note.getType().toUpperCase(Locale.ROOT);
        if (!type.equals("TEXT") && !type.equals("TODO")) {
            throw new IllegalArgumentException("Note type must be TEXT or TODO");
        }
        if (note.getDeadline() == null && note.getDeadlineTime() != null) {
            throw new IllegalArgumentException("Deadline time requires a date");
        }
        note.setType(type);
        if (note.getTitle() == null) note.setTitle("");
        if (note.getContent() == null) note.setContent("");
        if (note.getColor() == null || note.getColor().isBlank()) {
            note.setColor("#FFF2AC");
        }
        if (type.equals("TEXT") || note.getItems() == null) {
            note.setItems(List.of());
        }
        for (ChecklistItem item : note.getItems()) {
            if (item == null || item.getText() == null || item.getText().isBlank()) {
                throw new IllegalArgumentException("Checklist item text is required");
            }
        }
    }

    private void saveItems(Note note) {
        int position = 0;
        for (ChecklistItem item : note.getItems()) {
            String id = item.getId();
            if (id == null || id.isBlank()) id = UUID.randomUUID().toString();
            jdbc.update("""
                    INSERT INTO checklist_items (id, note_id, text, done, position)
                    VALUES (?, ?, ?, ?, ?)
                    """, id, note.getId(), item.getText(), item.isDone() ? 1 : 0,
                    position++);
        }
    }

    private void loadItems(Note note) {
        List<ChecklistItem> items = jdbc.query("""
                SELECT id, note_id, text, done, position
                FROM checklist_items WHERE note_id = ? ORDER BY position, id
                """, (row, index) -> {
                    ChecklistItem item = new ChecklistItem();
                    item.setId(row.getString("id"));
                    item.setNoteId(row.getString("note_id"));
                    item.setText(row.getString("text"));
                    item.setDone(row.getInt("done") != 0);
                    item.setPosition(row.getInt("position"));
                    return item;
                }, note.getId());
        note.setItems(items);
    }

    private Note mapNote(ResultSet row, int rowNumber) throws SQLException {
        Note note = new Note();
        note.setId(row.getString("id"));
        note.setTitle(row.getString("title"));
        note.setContent(row.getString("content"));
        note.setType(row.getString("type"));
        note.setColor(row.getString("color"));
        note.setCompleted(row.getInt("completed") != 0);
        note.setAlwaysOnTop(row.getInt("always_on_top") != 0);
        String deadline = row.getString("deadline");
        String time = row.getString("deadline_time");
        note.setDeadline(deadline == null ? null : LocalDate.parse(deadline));
        note.setDeadlineTime(time == null ? null : LocalTime.parse(time));
        note.setCreatedAt(parseDateTime(row.getString("created_at")));
        note.setUpdatedAt(parseDateTime(row.getString("updated_at")));
        note.setDeletedAt(parseDateTime(row.getString("deleted_at")));
        return note;
    }

    private LocalDateTime parseDateTime(String value) {
        return value == null ? null : LocalDateTime.parse(value);
    }

    private String dateText(LocalDate value) {
        return value == null ? null : value.toString();
    }

    private String timeText(LocalTime value) {
        return value == null ? null : value.toString();
    }
}
