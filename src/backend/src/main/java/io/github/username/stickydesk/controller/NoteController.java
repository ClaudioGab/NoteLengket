package io.github.username.stickydesk.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import io.github.username.stickydesk.domain.model.Note;
import io.github.username.stickydesk.service.NoteService;

@RestController
@RequestMapping("/api/notes")
public class NoteController {

    private final NoteService service;

    public NoteController(NoteService service) {
        this.service = service;
    }

    @GetMapping
    public List<Note> getAllNotes() {
        return service.getAllNotes();
    }

    @GetMapping("/deleted")
    public List<Note> getDeletedNotes() {
        return service.getDeletedNotes();
    }

    @GetMapping("/{id}")
    public Note getNoteById(@PathVariable String id) {
        return service.getNoteById(id);
    }

    @PostMapping
    public ResponseEntity<Note> createNote(
            @RequestBody Note note) {

        Note saved = service.createNote(note);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(saved);
    }

    @PutMapping
    public Note updateNote(@RequestBody Note note) {
        return service.updateNote(note);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNote(@PathVariable String id) {
        service.deleteNote(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/restore")
    public Note restoreNote(@PathVariable String id) {
        return service.restoreNote(id);
    }

    @DeleteMapping("/{id}/permanent")
    public ResponseEntity<Void> deletePermanently(@PathVariable String id) {
        service.deletePermanently(id);
        return ResponseEntity.noContent().build();
    }
}
