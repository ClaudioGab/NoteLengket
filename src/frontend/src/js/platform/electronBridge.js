/**
 * Electron IPC Bridge Adapter
 *
 * Connects the UI to Electron native window capabilities when running inside
 * Electron, while remaining cleanly inactive (no fake browser floating divs)
 * when viewed in a standard web browser.
 */
(function (global) {
  'use strict';

  function getApi() {
    return global.stickyDeskElectron || null;
  }

  const ElectronBridge = {
    isElectron() {
      return Boolean(getApi());
    },

    async openFloatingNote(note) {
      if (!note || !note.id) return { supported: false };
      const api = getApi();
      const fallbackUrl = `floating-note.html?noteId=${encodeURIComponent(note.id)}`;

      if (!api) {
        return {
          supported: false,
          fallbackUrl
        };
      }

      const result = await api.openFloatingNote({
        noteId: note.id,
        alwaysOnTop: Boolean(note.alwaysOnTop)
      });
      return { supported: true, ...result };
    },

    async closeFloatingNote(noteId) {
      const api = getApi();
      if (!api) {
        return { supported: false };
      }
      return api.closeFloatingNote(noteId);
    },

    async setAlwaysOnTop(noteId, enabled) {
      const api = getApi();
      if (!api) {
        return { supported: false, alwaysOnTop: Boolean(enabled) };
      }
      return api.setAlwaysOnTop(noteId, Boolean(enabled));
    },

    broadcastNoteSync(payload) {
      const api = getApi();
      if (api) {
        api.broadcastNoteChange(payload);
      }
    },

    onNoteSynced(callback) {
      const unsubscribers = [];
      const api = getApi();
      if (api && typeof api.onNoteSynced === 'function') {
        unsubscribers.push(api.onNoteSynced(callback));
      }

      // Cross-tab localStorage sync when inspecting index.html and floating-note.html in a browser
      const onStorage = (event) => {
        if (event.key === global.StickyDesk.STORAGE_KEYS.NOTES) {
          callback({ source: 'storage' });
        }
      };
      global.addEventListener('storage', onStorage);
      unsubscribers.push(() => global.removeEventListener('storage', onStorage));

      return () => unsubscribers.forEach((fn) => fn());
    }
  };

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.ElectronBridge = ElectronBridge;
})(window);
