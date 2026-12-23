package io.github.username.stickydesk.domain.model;

public class ChecklistItem {
    private String id;
    private String noteId;
    private String text;
    private boolean done;
    private int position;

    public boolean isDone(){
        return done;
    }

}