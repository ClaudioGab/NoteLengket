package io.github.username.stickydesk.service;

import java.util.List;
import java.util.NoSuchElementException;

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

    public List<Note> getDeletedNotes(){
        return repository.findDeleted();
    }

    public Note getNoteById(String id){
        return repository.findById(id).orElseThrow(() -> notFound(id));
    }

    public Note createNote(Note note){
        if (hasChecklist(note)) {
            note.setCompleted(calculateCompletion(note.getItems()));
        }
        return repository.save(note);
    }

    public Note updateNote(Note note){
        // Status dihitung ulang hanya kalau centang atau isi daftar item berubah,
        // supaya pengguna tetap bisa menandai selesai/belum secara manual.
        if (hasChecklist(note)) {
            repository.findById(note.getId())
                    .filter(stored -> !checkState(stored.getItems()).equals(checkState(note.getItems())))
                    .ifPresent(stored -> note.setCompleted(calculateCompletion(note.getItems())));
        }
        return repository.update(note);
    }

    public void deleteNote(String id){
        requireChanged(repository.softDelete(id), id);
    }

    public Note restoreNote(String id){
        requireChanged(repository.restore(id), id);
        return getNoteById(id);
    }

    public void deletePermanently(String id){
        // Hapus permanen hanya boleh untuk catatan yang sudah ada di Deleted.
        if (getNoteById(id).getDeletedAt() == null) {
            throw new IllegalArgumentException("Delete the note before deleting it permanently");
        }
        requireChanged(repository.deletePermanently(id), id);
    }

    public boolean calculateCompletion(List<ChecklistItem> items){
        if(items.isEmpty()){
            return false;
        }

        return items.stream().allMatch(item -> item.isDone());
    }

    private boolean hasChecklist(Note note) {
        return "TODO".equalsIgnoreCase(note.getType())
                && note.getItems() != null
                && !note.getItems().isEmpty()
                && note.getItems().stream().allMatch(item -> item != null);
    }

    // Urutan item tidak ikut dibandingkan.
    private List<String> checkState(List<ChecklistItem> items) {
        return items.stream()
                .map(item -> item.getId() + ":" + item.isDone())
                .sorted()
                .toList();
    }

    private void requireChanged(boolean changed, String id) {
        if (!changed) {
            throw notFound(id);
        }
    }

    private NoSuchElementException notFound(String id) {
        return new NoSuchElementException("Note not found: " + id);
    }
}
