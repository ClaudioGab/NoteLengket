/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */

package io.github.username.stickydesk.dto;


public record CheckListItemRequest (
    String text,
    boolean done,
    int position
) {}
