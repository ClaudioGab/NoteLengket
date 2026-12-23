package io.github.username.stickydesk.repository.sqlite;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import io.github.username.stickydesk.domain.model.CalendarEvent;
import io.github.username.stickydesk.repository.CalendarRepository;

@Repository
public class SqliteCalendarRepository implements CalendarRepository {

    private static final String SELECT_EVENT = """
            SELECT id, title, date, start_time, end_time, all_day,
                   location, description, color
            FROM calendar_events
            """;

    private final JdbcTemplate jdbc;

    public SqliteCalendarRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<CalendarEvent> findAll() {
        return jdbc.query(SELECT_EVENT + " ORDER BY date, start_time, id",
                this::mapEvent);
    }

    @Override
    public Optional<CalendarEvent> findById(String id) {
        return jdbc.query(SELECT_EVENT + " WHERE id = ?", this::mapEvent, id)
                .stream().findFirst();
    }

    @Override
    public List<CalendarEvent> findByDateRange(LocalDate start, LocalDate end) {
        Objects.requireNonNull(start, "start");
        Objects.requireNonNull(end, "end");
        if (end.isBefore(start)) {
            throw new IllegalArgumentException("End must be on or after start");
        }
        return jdbc.query(SELECT_EVENT + " WHERE date BETWEEN ? AND ? ORDER BY date, start_time, id",
                this::mapEvent, start.toString(), end.toString());
    }

    @Override
    public CalendarEvent save(CalendarEvent event) {
        prepareEvent(event);
        if (event.getId() == null || event.getId().isBlank()) {
            event.setId(UUID.randomUUID().toString());
        }
        String now = LocalDateTime.now().toString();
        jdbc.update("""
                INSERT INTO calendar_events
                    (id, title, date, start_time, end_time, all_day, location,
                     description, color, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                event.getId(), event.getTitle(), event.getDate().toString(),
                timeText(event.getStartTime()), timeText(event.getEndTime()),
                event.isAllDay() ? 1 : 0, event.getLocation(), event.getDescription(),
                event.getColor(), now, now);
        return event;
    }

    @Override
    public CalendarEvent update(CalendarEvent event) {
        prepareEvent(event);
        if (event.getId() == null || event.getId().isBlank()) {
            throw new IllegalArgumentException("Event ID is required");
        }
        int changed = jdbc.update("""
                UPDATE calendar_events
                SET title = ?, date = ?, start_time = ?, end_time = ?, all_day = ?,
                    location = ?, description = ?, color = ?, updated_at = ?
                WHERE id = ?
                """,
                event.getTitle(), event.getDate().toString(),
                timeText(event.getStartTime()), timeText(event.getEndTime()),
                event.isAllDay() ? 1 : 0, event.getLocation(), event.getDescription(),
                event.getColor(), LocalDateTime.now().toString(), event.getId());
        if (changed == 0) {
            throw new NoSuchElementException("Event not found: " + event.getId());
        }
        return event;
    }

    @Override
    public boolean delete(String id) {
        return jdbc.update("DELETE FROM calendar_events WHERE id = ?", id) > 0;
    }

    private void prepareEvent(CalendarEvent event) {
        Objects.requireNonNull(event, "event");
        if (event.getDate() == null) {
            throw new IllegalArgumentException("Event date is required");
        }
        if (event.getTitle() == null || event.getTitle().isBlank()) {
            throw new IllegalArgumentException("Event title is required");
        }
        if (event.isAllDay()) {
            event.setStartTime(null);
            event.setEndTime(null);
        }
        if (event.getLocation() == null) event.setLocation("");
        if (event.getDescription() == null) event.setDescription("");
        if (event.getColor() == null || event.getColor().isBlank()) event.setColor("#4D6A88");
    }

    private CalendarEvent mapEvent(ResultSet row, int rowNumber) throws SQLException {
        CalendarEvent event = new CalendarEvent();
        event.setId(row.getString("id"));
        event.setTitle(row.getString("title"));
        event.setDate(LocalDate.parse(row.getString("date")));
        event.setStartTime(parseTime(row.getString("start_time")));
        event.setEndTime(parseTime(row.getString("end_time")));
        event.setAllDay(row.getInt("all_day") != 0);
        event.setLocation(row.getString("location"));
        event.setDescription(row.getString("description"));
        event.setColor(row.getString("color"));
        return event;
    }

    private String timeText(LocalTime time) {
        return time == null ? null : time.toString();
    }

    private LocalTime parseTime(String time) {
        return time == null ? null : LocalTime.parse(time);
    }
}
