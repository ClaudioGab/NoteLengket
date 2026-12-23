package io.github.username.stickydesk.dto;

import java.time.LocalDate;
import java.util.List;

public record CreateNoteRequest (
    String title,
    String content,
    String type,
    String color,
    LocalDate deadline,
    LocalDate deadLineTime,
    List<CheckListItemRequest> items
) {}

