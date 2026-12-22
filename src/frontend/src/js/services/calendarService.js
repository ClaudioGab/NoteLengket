/**
 * StickyDesk Calendar Service
 *
 * Unifies:
 * 1. Tasks sourced directly from active Notes that have a deadline
 *    (automatically excluding soft-deleted notes).
 * 2. Standalone Calendar Events.
 *
 * Ensures completion status of Calendar tasks is shared directly with NoteService.
 */
(function (global) {
  'use strict';

  function generateId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function toIsoDateString(dateObj) {
    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(dateObj.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function parseIsoDate(isoDateStr) {
    if (!isoDateStr) return null;
    const [y, m, d] = isoDateStr.split('-').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }

  const CalendarService = {
    toIsoDateString,
    parseIsoDate,

    getAllEvents() {
      return global.StickyDesk.StorageRepository.getEvents();
    },

    getEventById(eventId) {
      return this.getAllEvents().find((ev) => ev.id === eventId) || null;
    },

    createEvent(payload) {
      const events = this.getAllEvents();
      const now = new Date().toISOString();
      const allDay = Boolean(payload.allDay);

      const newEvent = {
        id: generateId('event'),
        title: String(payload.title || '').trim() || 'Untitled Event',
        date: payload.date || toIsoDateString(new Date()),
        startTime: allDay ? '' : (payload.startTime || '09:00'),
        endTime: allDay ? '' : (payload.endTime || '10:00'),
        allDay,
        location: String(payload.location || '').trim(),
        notes: String(payload.notes || '').trim(),
        color: payload.color || '#4D6A88',
        createdAt: now,
        updatedAt: now
      };

      events.push(newEvent);
      global.StickyDesk.StorageRepository.saveEvents(events);
      return newEvent;
    },

    updateEvent(eventId, updates) {
      const events = this.getAllEvents();
      const index = events.findIndex((ev) => ev.id === eventId);
      if (index === -1) return null;

      const current = events[index];
      const allDay = updates.allDay !== undefined ? Boolean(updates.allDay) : Boolean(current.allDay);

      const updated = {
        ...current,
        title: updates.title !== undefined ? (String(updates.title).trim() || 'Untitled Event') : current.title,
        date: updates.date !== undefined ? updates.date : current.date,
        allDay,
        startTime: allDay ? '' : (updates.startTime !== undefined ? updates.startTime : current.startTime),
        endTime: allDay ? '' : (updates.endTime !== undefined ? updates.endTime : current.endTime),
        location: updates.location !== undefined ? String(updates.location).trim() : current.location,
        notes: updates.notes !== undefined ? String(updates.notes).trim() : current.notes,
        color: updates.color !== undefined ? updates.color : current.color,
        updatedAt: new Date().toISOString()
      };

      events[index] = updated;
      global.StickyDesk.StorageRepository.saveEvents(events);
      return updated;
    },

    deleteEvent(eventId) {
      const events = this.getAllEvents();
      const next = events.filter((ev) => ev.id !== eventId);
      global.StickyDesk.StorageRepository.saveEvents(next);
      return next.length !== events.length;
    },

    /**
     * Returns unified items for a given date (`YYYY-MM-DD`):
     * - Note tasks with matching `deadline` (excludes deleted notes)
     * - Standalone calendar events on matching `date`
     */
    getItemsForDate(isoDate) {
      const activeNotes = global.StickyDesk.NoteService.getActiveNotes();
      const tasks = activeNotes
        .filter((note) => note.deadline === isoDate)
        .map((note) => ({
          kind: 'task',
          id: note.id,
          title: note.title || (note.type === 'todo' ? 'Checklist Note' : note.content.slice(0, 42) || 'Untitled Note'),
          date: note.deadline,
          time: note.deadlineTime || '',
          allDay: !note.deadlineTime,
          completed: Boolean(note.completed),
          color: note.color,
          note
        }));

      const events = this.getAllEvents()
        .filter((ev) => ev.date === isoDate)
        .map((ev) => ({
          kind: 'event',
          id: ev.id,
          title: ev.title,
          date: ev.date,
          time: ev.allDay ? '' : (ev.startTime || ''),
          endTime: ev.allDay ? '' : (ev.endTime || ''),
          allDay: Boolean(ev.allDay || !ev.startTime),
          color: ev.color || '#4D6A88',
          event: ev
        }));

      const combined = [...events, ...tasks];
      combined.sort((a, b) => {
        if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
        if (a.time && b.time && a.time !== b.time) return a.time.localeCompare(b.time);
        if (a.kind !== b.kind) return a.kind === 'event' ? -1 : 1;
        return a.title.localeCompare(b.title);
      });

      return combined;
    }
  };

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.CalendarService = CalendarService;
})(window);
