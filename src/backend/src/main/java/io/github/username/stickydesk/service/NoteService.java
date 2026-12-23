package io.github.username.stickydesk.service;

import java.util.List;

import org.springframework.stereotype.Service;

import io.github.username.stickydesk.domain.model.ChecklistItem;
import io.github.username.stickydesk.domain.model.Note;
import io.github.username.stickydesk.repository.NoteRepository;

@Service
public class NoteService {
    private final NoteRepository repository;

    
    public NoteService(NoteRepository repository) {
        this.repository = repository;
    }

    public List<Note> getAllNotes(){
        return repository.findAll();
    }

    public Note getNoteById(String id){
        return repository.findById(id).orElseThrow(() -> new IllegalArgumentException("Can't find this Note"));
    }

    public Note createNote(Note note){
        return repository.save(note);
    }

    public Note updateNote(Note note){
        return repository.update(note);
    }

    public boolean deleteNote(String id){
        return repository.softDelete(id);
    }

    public boolean restoreNote(String id){
        return repository.restore(id);
    }

    public boolean deletePermanently(String id){
        return repository.deletePermanently(id);
    }

    public boolean calculateCompletion(List<ChecklistItem> items){
        if(items.isEmpty()){
            return false;
        }

        return items.stream().allMatch(item -> item.isDone());
    }
}
