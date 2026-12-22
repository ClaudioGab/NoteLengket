/**
 * StickyDesk Storage Repository
 *
 * Manages local persistence using localStorage seeded from MockData.
 * Organized with clear CRUD methods so a future Spring Boot REST adapter
 * can replace local storage calls without changing UI components.
 */
(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    NOTES: 'stickydesk.v1.notes',
    EVENTS: 'stickydesk.v1.events',
    INITIALIZED: 'stickydesk.v1.initialized'
  };

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function ensureSeeded() {
    const initialized = global.localStorage.getItem(STORAGE_KEYS.INITIALIZED);
    if (!initialized) {
      const notes = global.StickyDesk.MockData.createInitialNotes();
      const events = global.StickyDesk.MockData.createInitialEvents();
      global.localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
      global.localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
      global.localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    }
  }

  const StorageRepository = {
    /**
     * Future backend integration point:
     * Replace localStorage reads/writes here with async HTTP calls
     * once the Java Spring Boot + SQLite REST API is implemented.
     */
    mode: 'local-mock',

    getNotes() {
      ensureSeeded();
      return safeParse(global.localStorage.getItem(STORAGE_KEYS.NOTES), []);
    },

    saveNotes(notes) {
      global.localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
    },

    getEvents() {
      ensureSeeded();
      return safeParse(global.localStorage.getItem(STORAGE_KEYS.EVENTS), []);
    },

    saveEvents(events) {
      global.localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));
    },

    resetDemoData() {
      const notes = global.StickyDesk.MockData.createInitialNotes();
      const events = global.StickyDesk.MockData.createInitialEvents();
      this.saveNotes(notes);
      this.saveEvents(events);
      global.localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
      return { notes, events };
    }
  };

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.StorageRepository = StorageRepository;
  global.StickyDesk.STORAGE_KEYS = STORAGE_KEYS;
})(window);
