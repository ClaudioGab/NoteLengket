/**
 * Sticky Note Card Component
 *
 * Renders a sticky note in either active mode (Complete / Edit / Delete hover bar)
 * or deleted mode (Restore / Delete Permanently hover bar).
 */
(function (global) {
  'use strict';

  function formatDeadlineLabel(deadline, time) {
    if (!deadline) return { text: '', overdue: false };
    const todayIso = global.StickyDesk.CalendarService.toIsoDateString(new Date());
    const date = global.StickyDesk.CalendarService.parseIsoDate(deadline);
    if (!date) return { text: deadline, overdue: false };

    let dayLabel;
    if (deadline === todayIso) {
      dayLabel = 'Today';
    } else {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      if (deadline === global.StickyDesk.CalendarService.toIsoDateString(tomorrow)) {
        dayLabel = 'Tomorrow';
      } else {
        dayLabel = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
    }

    const fullText = time ? `${dayLabel}, ${time}` : dayLabel;
    return {
      text: fullText,
      overdue: deadline < todayIso
    };
  }

  function createIconSvg(type) {
    switch (type) {
      case 'check':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>';
      case 'undo':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>';
      case 'edit':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
      case 'trash':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>';
      case 'calendar':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
      case 'popout':
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
      default:
        return '';
    }
  }

  function createNoteCard(note, options = {}) {
    const {
      isDeletedMode = false,
      onToggleComplete,
      onToggleTodoItem,
      onEdit,
      onDelete,
      onRestore,
      onPermanentDelete,
      onOpenFloating
    } = options;

    const card = document.createElement('article');
    card.className = 'note-card';
    card.dataset.noteId = note.id;

    if (isDeletedMode) {
      card.classList.add('is-deleted');
    } else if (note.completed) {
      card.classList.add('is-completed');
    } else {
      card.style.setProperty('--note-bg', note.color || '#FFF2AC');
      if (global.StickyDesk.NoteService.isDarkInkNeeded(note.color)) {
        card.classList.add('is-dark-ink');
      }
    }

    // Header (Title + subtle Electron floating window trigger)
    const header = document.createElement('div');
    header.className = 'note-card-header';

    const title = document.createElement('h3');
    title.className = 'note-card-title';
    title.textContent = note.title || (note.type === 'todo' ? 'Checklist' : 'Untitled Note');
    header.appendChild(title);

    if (!isDeletedMode && typeof onOpenFloating === 'function') {
      const popoutBtn = document.createElement('button');
      popoutBtn.type = 'button';
      popoutBtn.className = 'note-popout-btn';
      popoutBtn.title = 'Open floating window (Electron IPC)';
      popoutBtn.setAttribute('aria-label', 'Open floating window');
      popoutBtn.innerHTML = createIconSvg('popout');
      popoutBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onOpenFloating(note);
      });
      header.appendChild(popoutBtn);
    }

    card.appendChild(header);

    // Body: Text Only OR To-Do Checklist
    if (note.type === 'todo') {
      const list = document.createElement('ul');
      list.className = 'note-checklist';

      const items = note.items || [];
      const maxVisible = 6;
      const visibleItems = items.slice(0, maxVisible);

      for (const item of visibleItems) {
        const li = document.createElement('li');
        li.className = `note-check-item${item.done ? ' is-done' : ''}`;

        const checkboxBtn = document.createElement('button');
        checkboxBtn.type = 'button';
        checkboxBtn.className = 'note-check-toggle';
        checkboxBtn.setAttribute('aria-label', `${item.done ? 'Uncheck' : 'Check'} ${item.text}`);
        checkboxBtn.innerHTML = item.done
          ? '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>'
          : '';

        const textSpan = document.createElement('span');
        textSpan.className = 'note-check-text';
        textSpan.textContent = item.text;

        if (!isDeletedMode && typeof onToggleTodoItem === 'function') {
          const handleToggle = (e) => {
            e.stopPropagation();
            onToggleTodoItem(note.id, item.id);
          };
          checkboxBtn.addEventListener('click', handleToggle);
          textSpan.addEventListener('click', handleToggle);
        } else {
          checkboxBtn.disabled = true;
        }

        li.appendChild(checkboxBtn);
        li.appendChild(textSpan);
        list.appendChild(li);
      }

      if (items.length > maxVisible) {
        const more = document.createElement('li');
        more.className = 'note-checklist-more';
        more.textContent = `+${items.length - maxVisible} more items`;
        list.appendChild(more);
      }

      if (items.length === 0) {
        const emptyChecklist = document.createElement('li');
        emptyChecklist.className = 'note-checklist-more';
        emptyChecklist.style.paddingLeft = '0';
        emptyChecklist.textContent = 'No checklist items yet';
        list.appendChild(emptyChecklist);
      }

      card.appendChild(list);
    } else {
      const body = document.createElement('div');
      body.className = 'note-card-body';
      body.textContent = note.content || '';
      card.appendChild(body);
    }

    // Metadata Row (Deadline / Deleted date / Completed tag)
    const metaParts = [];
    if (note.deadline) {
      const deadlineInfo = formatDeadlineLabel(note.deadline, note.deadlineTime);
      metaParts.push({
        text: deadlineInfo.text,
        icon: 'calendar',
        overdue: !note.completed && !isDeletedMode && deadlineInfo.overdue
      });
    }
    if (isDeletedMode && note.deletedAt) {
      const deletedDate = new Date(note.deletedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
      });
      metaParts.push({ text: `Deleted ${deletedDate}`, icon: 'trash', overdue: false });
    } else if (note.completed) {
      metaParts.push({ text: 'Completed', icon: 'check', overdue: false });
    }

    if (metaParts.length > 0) {
      const metaRow = document.createElement('div');
      metaRow.className = 'note-meta-row';
      for (const part of metaParts) {
        const badge = document.createElement('span');
        badge.className = `note-badge${part.overdue ? ' is-overdue' : ''}`;
        badge.innerHTML = `${createIconSvg(part.icon)}<span></span>`;
        badge.querySelector('span').textContent = part.text;
        metaRow.appendChild(badge);
      }
      card.appendChild(metaRow);
    }

    // Bottom Hover Action Bar
    const actionBar = document.createElement('div');
    actionBar.className = 'note-actions-bar';

    if (isDeletedMode) {
      const restoreBtn = document.createElement('button');
      restoreBtn.type = 'button';
      restoreBtn.className = 'note-action-btn';
      restoreBtn.innerHTML = `${createIconSvg('undo')}<span>Restore</span>`;
      restoreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (onRestore) onRestore(note.id);
      });

      const permDeleteBtn = document.createElement('button');
      permDeleteBtn.type = 'button';
      permDeleteBtn.className = 'note-action-btn is-danger';
      permDeleteBtn.innerHTML = `${createIconSvg('trash')}<span>Delete Forever</span>`;
      permDeleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (onPermanentDelete) onPermanentDelete(note);
      });

      actionBar.appendChild(restoreBtn);
      actionBar.appendChild(permDeleteBtn);
    } else {
      // Strictly the 3 requested note actions at bottom on hover: Complete, Edit, Delete
      const completeBtn = document.createElement('button');
      completeBtn.type = 'button';
      completeBtn.className = 'note-action-btn';
      completeBtn.innerHTML = note.completed
        ? `${createIconSvg('undo')}<span>Undone</span>`
        : `${createIconSvg('check')}<span>Complete</span>`;
      completeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (onToggleComplete) onToggleComplete(note.id);
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'note-action-btn';
      editBtn.innerHTML = `${createIconSvg('edit')}<span>Edit</span>`;
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (onEdit) onEdit(note);
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'note-action-btn is-danger';
      deleteBtn.innerHTML = `${createIconSvg('trash')}<span>Delete</span>`;
      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (onDelete) onDelete(note);
      });

      actionBar.appendChild(completeBtn);
      actionBar.appendChild(editBtn);
      actionBar.appendChild(deleteBtn);
    }

    card.appendChild(actionBar);
    return card;
  }

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.NoteCard = { createNoteCard };
})(window);
