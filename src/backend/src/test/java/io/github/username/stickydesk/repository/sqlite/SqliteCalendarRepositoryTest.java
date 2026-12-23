package io.github.username.stickydesk.repository.sqlite;

import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDate;
import java.time.LocalTime;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

import io.github.username.stickydesk.domain.model.CalendarEvent;

class SqliteCalendarRepositoryTest {
    private SingleConnectionDataSource dataSource;
    private SqliteCalendarRepository repository;

    @BeforeEach
    void setUp() {
        dataSource = new SingleConnectionDataSource("jdbc:sqlite::memory:", true);
        new ResourceDatabasePopulator(
                new ClassPathResource("db/migration/V1__initial_schema.sql"),
                new ClassPathResource("db/migration/V2__always_on_top.sql"))
                .execute(dataSource);
        repository = new SqliteCalendarRepository(new JdbcTemplate(dataSource));
    }

    @AfterEach
    void tearDown() {
        dataSource.destroy();
    }

    @Test
    void savesFindsUpdatesAndDeletesEvent() {
        CalendarEvent event = new CalendarEvent();
        event.setTitle("Belajar Java");
        event.setDate(LocalDate.of(2026, 12, 23));
        event.setStartTime(LocalTime.of(9, 0));
        event.setEndTime(LocalTime.of(10, 0));

        repository.save(event);
        assertNotNull(event.getId());

        CalendarEvent stored = repository.findById(event.getId()).orElseThrow();
        assertEquals("Belajar Java", stored.getTitle());
        assertEquals(LocalTime.of(9, 0), stored.getStartTime());

        stored.setTitle("Belajar Spring");
        repository.update(stored);
        assertEquals("Belajar Spring",
                repository.findById(stored.getId()).orElseThrow().getTitle());

        assertTrue(repository.delete(stored.getId()));
        assertFalse(repository.delete(stored.getId()));
        assertTrue(repository.findById(stored.getId()).isEmpty());
    }

    @Test
    void findsEventsWithinInclusiveDateRange() {
        CalendarEvent event = new CalendarEvent();
        event.setTitle("Libur");
        event.setDate(LocalDate.of(2026, 12, 23));
        event.setAllDay(true);
        event.setStartTime(LocalTime.of(9, 0));
        repository.save(event);

        assertNull(repository.findById(event.getId()).orElseThrow().getStartTime());
        assertEquals(1, repository.findByDateRange(
                LocalDate.of(2026, 12, 23), LocalDate.of(2026, 12, 23)).size());
        assertTrue(repository.findByDateRange(
                LocalDate.of(2026, 12, 24), LocalDate.of(2026, 12, 31)).isEmpty());
        assertThrows(IllegalArgumentException.class, () -> repository.findByDateRange(
                LocalDate.of(2026, 12, 24), LocalDate.of(2026, 12, 23)));
    }
}
