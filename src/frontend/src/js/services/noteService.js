/**
 * StickyDesk Note Service
 *
 * Encapsulates all note business logic:
 * - Creating and updating Text Only and To-Do List notes
 * - Auto-updating completion state when checklist items are toggled
 * - Sorting (Default, Newest, Oldest, Recently Updated, Alphabetical)
 * - Filtering (All, Undone, Completed, Color)
 * - Soft deletion, restoration, and permanent deletion
 */
(function (global) {
  'use strict';

  function generateId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function normalizeColor(hex) {
    return String(hex || '#FFF2AC').trim().toUpperCase();
  }

  function evaluateTodoCompletion(items, fallbackCompleted) {
    if (!Array.isArray(items) || items.length === 0) {
      return Boolean(fallbackCompleted);
    }
    return items.every((item) => Boolean(item.done));
  }

  const NoteService = {
    getAllNotesRaw() {
      return global.StickyDesk.StorageRepository.getNotes();
    },

    getActiveNotes() {
      return this.getAllNotesRaw().filter((note) => !note.deletedAt);
    },

    getDeletedNotes() {
      return this.getAllNotesRaw()
        .filter((note) => Boolean(note.deletedAt))
        .sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt));
    },

    getNoteById(noteId) {
      return this.getAllNotesRaw().find((note) => note.id === noteId) || null;
    },

    getCounts() {
      const all = this.getAllNotesRaw();
      let activeTotal = 0;
      let todoCount = 0;
      let completedCount = 0;
      let deletedCount = 0;

      for (const note of all) {
        if (note.deletedAt) {
          deletedCount += 1;
        } else {
          activeTotal += 1;
          if (note.completed) {
            completedCount += 1;
          } else {
            todoCount += 1;
          }
        }
      }

      return { activeTotal, todoCount, completedCount, deletedCount };
    },

    getUsedColors() {
      const presetHexes = new Set(
        global.StickyDesk.MockData.STICKY_COLORS.map((c) => c.hex.toUpperCase())
      );
      const customColors = new Set();
      for (const note of this.getActiveNotes()) {
        const hex = normalizeColor(note.color);
        if (!presetHexes.has(hex)) {
          customColors.add(hex);
        }
      }
      return Array.from(customColors);
    },

    queryNotes({ status = 'all', color = 'all', sortBy = 'default' } = {}) {
      let list = this.getActiveNotes();

      if (status === 'undone') {
        list = list.filter((n) => !n.completed);
      } else if (status === 'completed') {
        list = list.filter((n) => Boolean(n.completed));
      }

      if (color && color !== 'all') {
        const target = normalizeColor(color);
        list = list.filter((n) => normalizeColor(n.color) === target);
      }

      const sorted = [...list];
      sorted.sort((a, b) => {
        if (sortBy === 'default') {
          if (Boolean(a.completed) !== Boolean(b.completed)) {
            return a.completed ? 1 : -1;
          }
          return new Date(b.updatedAt) - new Date(a.updatedAt);
        }
        if (sortBy === 'newest') {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
        if (sortBy === 'oldest') {
          return new Date(a.createdAt) - new Date(b.createdAt);
        }
        if (sortBy === 'updated') {
          return new Date(b.updatedAt) - new Date(a.updatedAt);
        }
        if (sortBy === 'alpha') {
          const titleA = (a.title || a.content || 'Untitled').toLowerCase();
          const titleB = (b.title || b.content || 'Untitled').toLowerCase();
          return titleA.localeCompare(titleB);
        }
        return 0;
      });

      return sorted;
    },

    createNote(payload) {
      const type = payload.type === 'todo' ? 'todo' : 'text';
      const items = type === 'todo'
        ? (payload.items || [])
            .filter((item) => String(item.text || '').trim().length > 0)
            .map((item) => ({
              id: item.id || generateId('item'),
              text: String(item.text).trim(),
              done: Boolean(item.done)
            }))
        : [];

      const completed = type === 'todo' && items.length > 0
        ? evaluateTodoCompletion(items, payload.completed)
        : Boolean(payload.completed);

      return global.StickyDesk.StorageRepository.createNote({
        title: String(payload.title || '').trim(),
        type,
        content: type === 'text' ? String(payload.content || '').trim() : '',
        items,
        color: normalizeColor(payload.color || '#FFF2AC'),
        deadline: payload.deadline || null,
        deadlineTime: payload.deadline ? (payload.deadlineTime || '') : '',
        completed,
        alwaysOnTop: Boolean(payload.alwaysOnTop)
      });
    },

    updateNote(noteId, updates) {
      const current = this.getNoteById(noteId);
      if (!current) return Promise.resolve(null);

      const nextType = updates.type !== undefined ? (updates.type === 'todo' ? 'todo' : 'text') : current.type;
      const nextItems = nextType === 'todo'
        ? (updates.items !== undefined ? updates.items : current.items)
            .filter((item) => String(item.text || '').trim().length > 0)
            .map((item) => ({
              id: item.id || generateId('item'),
              text: String(item.text).trim(),
              done: Boolean(item.done)
            }))
        : [];

      let nextCompleted = updates.completed !== undefined ? Boolean(updates.completed) : Boolean(current.completed);
      if (nextType === 'todo' && nextItems.length > 0 && updates.items !== undefined && updates.completed === undefined) {
        nextCompleted = evaluateTodoCompletion(nextItems, nextCompleted);
      }

      const nextDeadline = updates.deadline !== undefined ? (updates.deadline || null) : current.deadline;
      const nextDeadlineTime = nextDeadline
        ? (updates.deadlineTime !== undefined ? updates.deadlineTime : (current.deadlineTime || ''))
        : '';

      const updated = {
        ...current,
        title: updates.title !== undefined ? String(updates.title).trim() : current.title,
        type: nextType,
        content: nextType === 'text'
          ? (updates.content !== undefined ? String(updates.content).trim() : current.content)
          : '',
        items: nextItems,
        color: updates.color !== undefined ? normalizeColor(updates.color) : current.color,
        deadline: nextDeadline,
        deadlineTime: nextDeadlineTime,
        completed: nextCompleted,
        alwaysOnTop: updates.alwaysOnTop !== undefined ? Boolean(updates.alwaysOnTop) : Boolean(current.alwaysOnTop),
        updatedAt: new Date().toISOString()
      };

      return global.StickyDesk.StorageRepository.saveNote(updated);
    },

    toggleComplete(noteId) {
      const current = this.getNoteById(noteId);
      if (!current) return Promise.resolve(null);

      return global.StickyDesk.StorageRepository.saveNote({
        ...current,
        completed: !current.completed,
        updatedAt: new Date().toISOString()
      });
    },

    toggleTodoItem(noteId, itemId) {
      const current = this.getNoteById(noteId);
      if (!current || current.type !== 'todo') return Promise.resolve(null);

      const nextItems = (current.items || []).map((item) =>
        item.id === itemId ? { ...item, done: !item.done } : item
      );

      // Requirement:
      // - When all items are checked, the note automatically becomes Completed.
      // - If at least one item remains unchecked, it becomes Undone.
      const nextCompleted = nextItems.length > 0
        ? nextItems.every((item) => item.done)
        : current.completed;

      return global.StickyDesk.StorageRepository.saveNote({
        ...current,
        items: nextItems,
        completed: nextCompleted,
        updatedAt: new Date().toISOString()
      });
    },

    softDeleteNote(noteId) {
      return global.StickyDesk.StorageRepository.softDeleteNote(noteId);
    },

    restoreNote(noteId) {
      return global.StickyDesk.StorageRepository.restoreNote(noteId);
    },

    permanentlyDeleteNote(noteId) {
      return global.StickyDesk.StorageRepository.deleteNotePermanently(noteId);
    },

    async emptyDeletedNotes() {
      for (const note of this.getDeletedNotes()) {
        await this.permanentlyDeleteNote(note.id);
      }
    },

    isDarkInkNeeded(hexColor) {
      const clean = normalizeColor(hexColor).replace('#', '');
      if (clean.length !== 6) return false;
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      return luminance < 0.54;
    }
  };

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.NoteService = NoteService;
})(window);
