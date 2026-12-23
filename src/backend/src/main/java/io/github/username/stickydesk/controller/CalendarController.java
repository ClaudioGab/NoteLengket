package io.github.username.stickydesk.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import io.github.username.stickydesk.domain.model.CalendarEvent;
import io.github.username.stickydesk.service.CalendarService;

@RestController
@RequestMapping("/api/events")
public class CalendarController {
    private final CalendarService service;

    public CalendarController(CalendarService service) {
        this.service = service;
    }

    @GetMapping
    public List<CalendarEvent> getEvents(@RequestParam LocalDate start, @RequestParam LocalDate end){
        return service.getEvents(start, end);
    }

    @PostMapping
    public ResponseEntity<CalendarEvent> createEvent(@RequestBody CalendarEvent event){
        return ResponseEntity.status(201).body(service.createEvent(event));
    }

    @PutMapping
    public CalendarEvent updateEvent(@RequestBody CalendarEvent event){
        return service.updateEvent(event);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEvent(@PathVariable String id){
        service.deleteEvent(id);
        return ResponseEntity.noContent().build();
    }
}
