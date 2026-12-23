// Jalankan dengan Electron dan STICKYDESK_SMOKE_DATA serta STICKYDESK_JAR.
const { app, BrowserWindow } = require('electron');

if (!process.env.STICKYDESK_SMOKE_DATA || !process.env.STICKYDESK_JAR) {
  throw new Error('Lokasi data uji dan JAR wajib diberikan.');
}
app.setPath('userData', process.env.STICKYDESK_SMOKE_DATA);
app.setName('StickyDesk smoke test');

let tested = false;
const timeout = setTimeout(() => {
  console.error('Electron smoke test timed out');
  process.exitCode = 1;
  app.quit();
}, 90000);

app.on('browser-window-created', (_event, window) => {
  window.hide();
  window.webContents.once('did-finish-load', async () => {
    if (tested || !window.webContents.getURL().endsWith('/index.html')) return;
    tested = true;
    try {
      const result = await window.webContents.executeJavaScript(`
        (async () => {
          const api = window.stickyDeskElectron;
          const created = await api.apiRequest({
            method: 'POST', path: '/api/notes',
            body: { title: 'Electron smoke test', type: 'TEXT', color: '#FFF2AC' }
          });
          if (!created.ok) throw new Error(created.error);
          const list = await api.apiRequest({ method: 'GET', path: '/api/notes' });
          if (!list.ok || !list.data.some(n => n.id === created.data.id)) {
            throw new Error('Note tidak ditemukan');
          }
          const opened = await api.openFloatingNote({ noteId: created.data.id });
          if (!opened.ok) throw new Error('Floating note gagal dibuka');
          await api.closeFloatingNote(created.data.id);
          return true;
        })()
      `);
      if (!result) throw new Error('IPC tidak memberi hasil');
      console.log('STICKYDESK_ELECTRON_SMOKE_OK');
    } catch (error) {
      console.error('Electron smoke test failed:', error);
      process.exitCode = 1;
    } finally {
      clearTimeout(timeout);
      app.quit();
    }
  });
});

app.on('will-quit', () => clearTimeout(timeout));
require('../electron/main');
