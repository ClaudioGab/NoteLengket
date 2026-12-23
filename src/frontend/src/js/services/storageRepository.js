/**
 * StickyDesk Storage Repository
 *
 * Menyimpan data lewat REST API (SQLite). `cache` hanya salinan di memori agar
 * UI bisa membaca data tanpa menunggu; sumber data aslinya adalah backend.
 */
(function (global) {
  'use strict';

  const cache = { notes: [], events: [] };
  const jobs = new Map(); // noteId -> penyimpanan yang sedang berjalan
  const unsaved = new Set(); // noteId yang gagal disimpan
  let revision = 0; // naik setiap ada perubahan lokal

  // Data demo lama di localStorage sudah tidak dipakai.
  for (const key of ['notes', 'events', 'initialized']) {
    global.localStorage.removeItem(`stickydesk.v1.${key}`);
  }

  async function request(method, path, body) {
    const api = global.stickyDeskElectron;
    if (!api) throw new Error('Buka lewat aplikasi Electron (npm start).');
    const result = await api.apiRequest({ method, path, body });
    if (!result.ok) throw new Error(result.error);
    return result.data;
  }

  const shortTime = (value) => (value ? value.slice(0, 5) : '');

  function noteFromApi(note) {
    return {
      ...note,
      type: note.type === 'TODO' ? 'todo' : 'text',
      deadlineTime: shortTime(note.deadlineTime),
      items: (note.items || []).map(({ id, text, done }) => ({ id, text, done }))
    };
  }

  function noteToApi(note) {
    return {
      id: note.id,
      title: note.title,
      content: note.content,
      type: note.type === 'todo' ? 'TODO' : 'TEXT',
      color: note.color,
      completed: Boolean(note.completed),
      alwaysOnTop: Boolean(note.alwaysOnTop),
      deadline: note.deadline || null,
      deadlineTime: note.deadline && note.deadlineTime ? note.deadlineTime : null,
      items: note.items || []
    };
  }

  // Di UI namanya `notes`, di backend namanya `description`.
  function eventFromApi({ description, startTime, endTime, ...event }) {
    return {
      ...event,
      notes: description || '',
      startTime: shortTime(startTime),
      endTime: shortTime(endTime)
    };
  }

  function eventToApi({ notes, startTime, endTime, ...event }) {
    return {
      ...event,
      description: notes || '',
      startTime: startTime || null,
      endTime: endTime || null
    };
  }

  function putNote(note) {
    const index = cache.notes.findIndex((n) => n.id === note.id);
    if (index === -1) cache.notes.unshift(note);
    else cache.notes[index] = note;
    return note;
  }

  const notePath = (id) => `/api/notes/${encodeURIComponent(id)}`;

  // Tunggu penyimpanan yang masih berjalan sebelum menghapus.
  async function settle(id) {
    await jobs.get(id)?.promise.catch(() => {});
  }

  const StorageRepository = {
    mode: 'rest-api',

    getNotes() {
      return cache.notes.slice();
    },

    getEvents() {
      return cache.events.slice();
    },

    async load() {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const before = revision;
        const [active, deleted, events] = await Promise.all([
          request('GET', '/api/notes'),
          request('GET', '/api/notes/deleted'),
          request('GET', '/api/events?start=0001-01-01&end=9999-12-31')
        ]);
        if (before !== revision && attempt < 2) continue;
        // Perubahan yang belum tersimpan tidak boleh tertimpa data server.
        const keep = cache.notes.filter((n) => jobs.has(n.id) || unsaved.has(n.id));
        cache.notes = [...active, ...deleted].map(noteFromApi);
        keep.forEach(putNote);
        cache.events = events.map(eventFromApi);
        return;
      }
    },

    async createNote(note) {
      const saved = noteFromApi(await request('POST', '/api/notes', noteToApi(note)));
      revision += 1;
      return putNote(saved);
    },

    /**
     * Ubah cache seketika lalu simpan berurutan. Kalau ada perubahan baru saat
     * masih menyimpan (misalnya sedang mengetik), versi terbaru dikirim lagi.
     */
    saveNote(note) {
      revision += 1;
      putNote(note);
      let job = jobs.get(note.id);
      if (job) {
        job.dirty = true;
        return job.promise;
      }
      job = { dirty: true };
      jobs.set(note.id, job);
      job.promise = (async () => {
        try {
          let saved;
          while (job.dirty) {
            job.dirty = false;
            const latest = cache.notes.find((n) => n.id === note.id);
            saved = await request('PUT', '/api/notes', noteToApi(latest));
          }
          unsaved.delete(note.id);
          revision += 1;
          return putNote(noteFromApi(saved));
        } catch (error) {
          unsaved.add(note.id);
          throw error;
        } finally {
          jobs.delete(note.id);
        }
      })();
      return job.promise;
    },

    /** Buang perubahan yang gagal disimpan; dipakai sebelum memuat ulang. */
    discardUnsaved() {
      unsaved.clear();
    },

    async softDeleteNote(id) {
      await settle(id);
      await request('DELETE', notePath(id));
      revision += 1;
      const note = cache.notes.find((n) => n.id === id);
      if (note) note.deletedAt = new Date().toISOString();
    },

    async restoreNote(id) {
      const saved = noteFromApi(await request('POST', `${notePath(id)}/restore`));
      revision += 1;
      return putNote(saved);
    },

    async deleteNotePermanently(id) {
      await request('DELETE', `${notePath(id)}/permanent`);
      revision += 1;
      cache.notes = cache.notes.filter((n) => n.id !== id);
    },

    async createEvent(event) {
      const saved = eventFromApi(await request('POST', '/api/events', eventToApi(event)));
      revision += 1;
      cache.events.push(saved);
      return saved;
    },

    async updateEvent(event) {
      const saved = eventFromApi(await request('PUT', '/api/events', eventToApi(event)));
      revision += 1;
      cache.events = cache.events.map((e) => (e.id === saved.id ? saved : e));
      return saved;
    },

    async deleteEvent(id) {
      await request('DELETE', `/api/events/${encodeURIComponent(id)}`);
      revision += 1;
      cache.events = cache.events.filter((e) => e.id !== id);
    }
  };

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.StorageRepository = StorageRepository;
})(window);
