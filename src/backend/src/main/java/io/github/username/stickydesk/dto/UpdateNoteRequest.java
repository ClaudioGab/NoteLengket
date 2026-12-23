package io.github.username.stickydesk.dto;

import java.time.LocalDate;
import java.util.List;

public record UpdateNoteRequest (
    String title,
    String content,
    String type,
    String color,
    boolean completed,
    LocalDate deadline,
    LocalDate deadlineTime,
    List<CheckListItemRequest> items
)    {}

