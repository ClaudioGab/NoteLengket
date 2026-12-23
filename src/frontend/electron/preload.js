/**
 * StickyDesk Electron Preload Script
 *
 * Exposes a minimal, context-isolated IPC API (`window.stickyDeskElectron`)
 * to the renderer without enabling Node.js integration inside the UI.
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('stickyDeskElectron', {
  platform: process.platform,

  apiRequest(request) {
    return ipcRenderer.invoke('stickydesk:api', request);
  },

  openFloatingNote(payload) {
    return ipcRenderer.invoke('stickydesk:open-floating-note', payload);
  },

  closeFloatingNote(noteId) {
    return ipcRenderer.invoke('stickydesk:close-floating-note', { noteId });
  },

  setAlwaysOnTop(noteId, alwaysOnTop) {
    return ipcRenderer.invoke('stickydesk:set-always-on-top', { noteId, alwaysOnTop });
  },

  broadcastNoteChange(payload) {
    ipcRenderer.send('stickydesk:sync-note-change', payload);
  },

  onNoteSynced(callback) {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('stickydesk:note-synced', listener);
    return () => ipcRenderer.removeListener('stickydesk:note-synced', listener);
  }
});
