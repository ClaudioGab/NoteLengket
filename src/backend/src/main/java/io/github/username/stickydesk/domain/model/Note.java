package io.github.username.stickydesk.domain.model;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public class Note {
    private String id;
    private String title;
    private String content;
    private String type;
    private String color;
    private boolean completed;
    private LocalDate deadline;
    private LocalTime deadlineTime;
    private List<ChecklistItem> items;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;
}
