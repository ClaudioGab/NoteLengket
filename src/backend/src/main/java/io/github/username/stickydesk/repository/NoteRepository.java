package io.github.username.stickydesk.repository;

import java.util.List;
import java.util.Optional;

import io.github.username.stickydesk.domain.model.Note;

public interface NoteRepository {
    List<Note> findAll();

    Optional<Note> findById(String id);

    Note save(Note note);

    Note update(Note note);

    boolean softDelete(String id);
    
    boolean restore(String id);

    boolean deletePermanently(String id);
}
