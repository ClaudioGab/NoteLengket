package io.github.username.stickydesk.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import io.github.username.stickydesk.domain.model.CalendarEvent;

public interface CalendarRepository {
    List<CalendarEvent> findAll();

    Optional<CalendarEvent> findById(String id);

    List<CalendarEvent> findByDateRange(LocalDate start, LocalDate end);

    CalendarEvent save(CalendarEvent event);

    CalendarEvent update(CalendarEvent event);

    boolean delete(String id);
}
