package io.github.username.stickydesk.domain.model;

public class ChecklistItem {
    private String id;
    private String noteId;
    private String text;
    private boolean done;
    private int position;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getNoteId() { return noteId; }
    public void setNoteId(String noteId) { this.noteId = noteId; }
    public String getText() { return text; }
    public void setText(String text) { this.text = text; }
    public void setDone(boolean done) { this.done = done; }
    public int getPosition() { return position; }
    public void setPosition(int position) { this.position = position; }

    public boolean isDone(){
        return done;
    }

}
