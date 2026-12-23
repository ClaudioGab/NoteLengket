/**
 * StickyDesk Main Application Controller
 *
 * Coordinates application state, sidebar navigation, view rendering,
 * modal workflows, and Electron IPC status/sync.
 */
(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const {
      NoteService,
      CalendarService,
      StorageRepository,
      ElectronBridge,
      Sidebar,
      NotesView,
      NoteModal,
      CalendarView,
      EventModal,
      DeletedView,
      Feedback
    } = global.StickyDesk;

    const state = {
      view: 'notes',          // 'notes' | 'calendar' | 'deleted'
      statusFilter: 'all',    // 'all' | 'undone' | 'completed'
      colorFilter: 'all',     // 'all' | '#HEX'
      sortBy: 'default',      // 'default' | 'newest' | 'oldest' | 'updated' | 'alpha'
      calendarMode: 'month',  // 'month' | 'week' | 'day'
      calendarDate: new Date()
    };

    const titleEl = document.getElementById('workspace-title');
    const subtitleEl = document.getElementById('workspace-subtitle');
    const headerActionsEl = document.getElementById('workspace-header-actions');
    const contentEl = document.getElementById('workspace-content');
    const electronDot = document.getElementById('electron-status-dot');
    const electronText = document.getElementById('electron-status-text');

    if (ElectronBridge.isElectron()) {
      electronDot.classList.remove('is-browser');
      electronText.textContent = 'Electron Desktop';
    }

    function notifySync(noteId) {
      ElectronBridge.broadcastNoteSync({ noteId, source: 'main-window' });
    }

    async function reload() {
      try {
        await StorageRepository.load();
        renderAll();
        return true;
      } catch (error) {
        Feedback.showToast(`Gagal memuat data: ${error.message}`, {
          actionLabel: 'Coba lagi',
          onAction: reload,
          duration: 15000
        });
        return false;
      }
    }

    /**
     * Menunggu penyimpanan selesai. Kalau gagal, tampilkan pesan dan kembalikan
     * tampilan ke data yang benar-benar tersimpan.
     */
    async function save(operation, { noteId, message } = {}) {
      renderAll(); // perubahan langsung terlihat
      try {
        const saved = await operation;
        if (noteId !== false) notifySync(noteId || saved?.id || null);
        renderAll();
        if (message) Feedback.showToast(message);
        return true;
      } catch (error) {
        Feedback.showToast(`Gagal menyimpan: ${error.message}`);
        StorageRepository.discardUnsaved();
        await reload();
        return false;
      }
    }

    async function handleOpenFloatingNote(note) {
      const result = await ElectronBridge.openFloatingNote(note);
      if (!result.supported) {
        Feedback.showToast('Electron IPC ready (running in web preview).', {
          actionLabel: 'Open Float UI',
          onAction: () => {
            global.open(result.fallbackUrl, '_blank', 'noopener');
          }
        });
      }
    }

    function handleCreateNote(defaultDeadline = '', defaultType = 'text') {
      NoteModal.openNoteModal({
        defaultDeadline,
        defaultType,
        onSave(payload) {
          return save(NoteService.createNote(payload), { message: 'Sticky note created.' });
        }
      });
    }

    function handleEditNote(note) {
      NoteModal.openNoteModal({
        note,
        onSave(payload) {
          return save(NoteService.updateNote(note.id, payload), { noteId: note.id, message: 'Note updated.' });
        },
        onOpenFloating: handleOpenFloatingNote
      });
    }

    async function handleSoftDeleteNote(note) {
      const deleted = await save(NoteService.softDeleteNote(note.id), { noteId: note.id });
      if (!deleted) return;
      Feedback.showToast('Moved note to Deleted.', {
        actionLabel: 'Undo',
        onAction: () => save(NoteService.restoreNote(note.id), { noteId: note.id })
      });
    }

    function handleOpenCalendarModal({
      mode = 'create',
      initialKind = 'task',
      defaultDate = '',
      defaultTime = '',
      event = null
    } = {}) {
      EventModal.openCalendarItemModal({
        mode,
        initialKind,
        defaultDate,
        defaultTime,
        event,
        onSaveTask(taskPayload) {
          return save(NoteService.createNote(taskPayload), { message: 'Task added to Calendar and Notes.' });
        },
        onSaveEvent(eventPayload, eventId) {
          return eventId
            ? save(CalendarService.updateEvent(eventId, eventPayload), { noteId: false, message: 'Calendar event updated.' })
            : save(CalendarService.createEvent(eventPayload), { noteId: false, message: 'Calendar event added.' });
        },
        onDeleteEvent(targetEvent) {
          Feedback.showConfirmModal({
            title: 'Delete Calendar Event',
            message: `Remove "${targetEvent.title}" from your calendar?`,
            confirmLabel: 'Delete Event',
            danger: true,
            onConfirm() {
              save(CalendarService.deleteEvent(targetEvent.id), { noteId: false, message: 'Calendar event deleted.' });
            }
          });
        }
      });
    }

    function renderWorkspaceHeader(counts) {
      headerActionsEl.innerHTML = '';

      if (state.view === 'notes') {
        if (state.statusFilter === 'undone') {
          titleEl.textContent = 'To Do';
          subtitleEl.textContent = `${counts.todoCount} active`;
        } else if (state.statusFilter === 'completed') {
          titleEl.textContent = 'Completed';
          subtitleEl.textContent = `${counts.completedCount} done`;
        } else {
          titleEl.textContent = 'Notes';
          subtitleEl.textContent = `${counts.activeTotal} total`;
        }
      } else if (state.view === 'calendar') {
        titleEl.textContent = 'Calendar';
        subtitleEl.textContent = 'Tasks & scheduled events';

        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'btn btn-primary';
        addBtn.innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <path d="M12 5v14M5 12h14"></path>
          </svg>
          <span>Add to Calendar</span>
        `;
        addBtn.addEventListener('click', () => {
          handleOpenCalendarModal({
            defaultDate: CalendarService.toIsoDateString(state.calendarDate)
          });
        });
        headerActionsEl.appendChild(addBtn);
      } else if (state.view === 'deleted') {
        titleEl.textContent = 'Deleted';
        subtitleEl.textContent = `${counts.deletedCount} in trash`;

        if (counts.deletedCount > 0) {
          const emptyBtn = document.createElement('button');
          emptyBtn.type = 'button';
          emptyBtn.className = 'btn btn-danger-ghost';
          emptyBtn.textContent = 'Empty Trash';
          emptyBtn.addEventListener('click', () => {
            Feedback.showConfirmModal({
              title: 'Empty Trash',
              message: `Permanently delete all ${counts.deletedCount} notes in Trash? This cannot be undone.`,
              confirmLabel: 'Delete All Forever',
              danger: true,
              onConfirm() {
                save(NoteService.emptyDeletedNotes(), { message: 'Trash emptied.' });
              }
            });
          });
          headerActionsEl.appendChild(emptyBtn);
        }
      }
    }

    function renderAll() {
      const counts = NoteService.getCounts();
      Sidebar.updateSidebar(state, counts);
      renderWorkspaceHeader(counts);

      if (state.view === 'notes') {
        NotesView.renderNotesView(contentEl, state, {
          onChangeStatusFilter(status) {
            state.statusFilter = status;
            renderAll();
          },
          onChangeColorFilter(color) {
            state.colorFilter = color;
            renderAll();
          },
          onChangeSort(sortBy) {
            state.sortBy = sortBy;
            renderAll();
          },
          onToggleComplete(noteId) {
            save(NoteService.toggleComplete(noteId), { noteId });
          },
          onToggleTodoItem(noteId, itemId) {
            save(NoteService.toggleTodoItem(noteId, itemId), { noteId });
          },
          onEditNote: handleEditNote,
          onDeleteNote: handleSoftDeleteNote,
          onCreateNote: () => handleCreateNote(),
          onOpenFloating: handleOpenFloatingNote
        });
      } else if (state.view === 'calendar') {
        CalendarView.renderCalendarView(contentEl, state, {
          onChangeMode(mode) {
            state.calendarMode = mode;
            renderAll();
          },
          onToday() {
            state.calendarDate = new Date();
            renderAll();
          },
          onStepDate(delta) {
            const d = new Date(state.calendarDate.getTime());
            if (state.calendarMode === 'month') {
              d.setMonth(d.getMonth() + delta);
            } else if (state.calendarMode === 'week') {
              d.setDate(d.getDate() + delta * 7);
            } else {
              d.setDate(d.getDate() + delta);
            }
            state.calendarDate = d;
            renderAll();
          },
          onOpenDayView(dateObj) {
            state.calendarDate = dateObj;
            state.calendarMode = 'day';
            renderAll();
          },
          onQuickAdd(isoDate, time = '', kind = 'task') {
            handleOpenCalendarModal({
              mode: 'create',
              initialKind: kind,
              defaultDate: isoDate,
              defaultTime: time
            });
          },
          onToggleTaskComplete(noteId) {
            save(NoteService.toggleComplete(noteId), { noteId });
          },
          onEditTaskNote(note) {
            handleEditNote(note);
          },
          onEditEvent(event) {
            handleOpenCalendarModal({
              mode: 'edit-event',
              event
            });
          }
        });
      } else if (state.view === 'deleted') {
        DeletedView.renderDeletedView(contentEl, {
          onRestore(noteId) {
            save(NoteService.restoreNote(noteId), { noteId, message: 'Note restored.' });
          },
          onPermanentDelete(note) {
            Feedback.showConfirmModal({
              title: 'Delete Forever',
              message: `Permanently delete "${note.title || 'Untitled Note'}"? This cannot be undone.`,
              confirmLabel: 'Delete Forever',
              danger: true,
              onConfirm() {
                save(NoteService.permanentlyDeleteNote(note.id), { noteId: note.id, message: 'Note permanently deleted.' });
              }
            });
          }
        });
      }
    }

    // Initialize Sidebar Navigation
    Sidebar.initSidebar({
      onNewNote: () => handleCreateNote(),
      onNavigate(view, statusFilter = 'all') {
        state.view = view;
        if (view === 'notes') {
          state.statusFilter = statusFilter;
        }
        renderAll();
      }
    });

    // Listen to changes from floating note windows or other tabs
    ElectronBridge.onNoteSynced(() => {
      reload();
    });

    // Keyboard shortcut: Ctrl/Cmd + N for quick new note (when no modal is open)
    document.addEventListener('keydown', (e) => {
      const modalOpen = document.getElementById('modal-root').children.length > 0;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n' && !modalOpen) {
        e.preventDefault();
        handleCreateNote();
      }
    });

    renderAll();
    reload();
  });
})(window);
