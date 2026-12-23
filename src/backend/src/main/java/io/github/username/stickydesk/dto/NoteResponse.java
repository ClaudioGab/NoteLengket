package io.github.username.stickydesk.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record NoteResponse (
    String id,
    String title,
    String content,
    String type,
    String color,
    boolean completed,
    LocalDate deadline,
    LocalDate deadlineTime,
    List<CheckListItemRequest> items,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    LocalDateTime deletedAt
){}

