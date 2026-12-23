package io.github.username.stickydesk.service;

import java.time.LocalDate;
import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;

import io.github.username.stickydesk.domain.model.CalendarEvent;
import io.github.username.stickydesk.repository.CalendarRepository;

@Service
public class CalendarService {
    private final CalendarRepository repository;

    public CalendarService(CalendarRepository repository) {
        this.repository = repository;
    }

    public List<CalendarEvent> getEvents(LocalDate start, LocalDate end){
        return repository.findByDateRange(start, end);
    }

    public CalendarEvent getEventById(String id){
        return repository.findById(id).orElseThrow(() -> new NoSuchElementException("Event not found: " + id));
    }

    public CalendarEvent createEvent(CalendarEvent event){
        return repository.save(event);
    }

    public CalendarEvent updateEvent(CalendarEvent event){
        return repository.update(event);
    }

    public void deleteEvent(String id){
        if (!repository.delete(id)) {
            throw new NoSuchElementException("Event not found: " + id);
        }
    }
}
