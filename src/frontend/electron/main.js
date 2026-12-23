/**
 * StickyDesk Electron Main Process
 *
 * Manages:
 * - Main desktop application window
 * - Independent frameless floating sticky note windows
 * - Always-on-top state per floating note window
 * - Cross-window state synchronization via IPC
 */
const path = require('path');
const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const { apiRequest, setBackendUrl } = require('./apiProxy');
const { createBackend } = require('./backend');

let mainWindow = null;
let backend = null;
let quitting = false;
let shutdownComplete = false;
const floatingWindows = new Map();

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1220,
    height: 780,
    minWidth: 920,
    minHeight: 620,
    backgroundColor: '#F5F3EF',
    title: 'StickyDesk',
    icon: path.join(__dirname, '../build/icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
    for (const win of floatingWindows.values()) {
      if (!win.isDestroyed()) {
        win.close();
      }
    }
    floatingWindows.clear();
  });
}

function createFloatingNoteWindow({ noteId, alwaysOnTop = false }) {
  if (!noteId) return { ok: false, error: 'Missing noteId' };

  const existing = floatingWindows.get(noteId);
  if (existing && !existing.isDestroyed()) {
    existing.focus();
    return { ok: true, focused: true };
  }

  const win = new BrowserWindow({
    width: 316,
    height: 360,
    minWidth: 250,
    minHeight: 240,
    frame: false,
    resizable: true,
    alwaysOnTop: Boolean(alwaysOnTop),
    backgroundColor: '#FFF2AC',
    title: 'StickyDesk Note',
    icon: path.join(__dirname, '../build/icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile(path.join(__dirname, '..', 'floating-note.html'), {
    query: { noteId }
  });

  floatingWindows.set(noteId, win);

  win.on('closed', () => {
    floatingWindows.delete(noteId);
  });

  return { ok: true, created: true };
}

function broadcastToOtherWindows(senderWebContents, channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents !== senderWebContents) {
    mainWindow.webContents.send(channel, payload);
  }
  for (const win of floatingWindows.values()) {
    if (!win.isDestroyed() && win.webContents !== senderWebContents) {
      win.webContents.send(channel, payload);
    }
  }
}

function registerIpcHandlers() {
  ipcMain.handle('stickydesk:api', (_event, request) => apiRequest(request));

  ipcMain.handle('stickydesk:open-floating-note', (_event, payload) => {
    return createFloatingNoteWindow(payload || {});
  });

  ipcMain.handle('stickydesk:close-floating-note', (_event, { noteId } = {}) => {
    const win = floatingWindows.get(noteId);
    if (win && !win.isDestroyed()) {
      win.close();
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle('stickydesk:set-always-on-top', (_event, { noteId, alwaysOnTop } = {}) => {
    const win = floatingWindows.get(noteId);
    if (win && !win.isDestroyed()) {
      win.setAlwaysOnTop(Boolean(alwaysOnTop), 'floating');
      return { ok: true, alwaysOnTop: Boolean(alwaysOnTop) };
    }
    return { ok: false };
  });

  ipcMain.on('stickydesk:sync-note-change', (event, payload) => {
    broadcastToOtherWindows(event.sender, 'stickydesk:note-synced', payload);
  });
}

const hasInstanceLock = app.requestSingleInstanceLock();
if (!hasInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    backend = createBackend({
      userDataPath: app.getPath('userData'),
      resourcesPath: app.isPackaged ? process.resourcesPath : undefined,
      onExit: (logPath) => {
        if (!quitting) {
          dialog.showErrorBox('StickyDesk', 'Backend berhenti. Periksa log di ' + logPath);
          app.quit();
        }
      }
    });
    try {
      const url = await backend.start();
      if (quitting) return;
      setBackendUrl(url);
      registerIpcHandlers();
      createMainWindow();

      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
      });
    } catch (error) {
      if (!quitting) {
        dialog.showErrorBox('StickyDesk gagal dimulai', error.message);
        app.quit();
      }
    }
  });
}

app.on('before-quit', (event) => {
  if (shutdownComplete || !hasInstanceLock) return;
  event.preventDefault();
  if (quitting) return;
  quitting = true;
  Promise.resolve(backend?.stop()).finally(() => {
    shutdownComplete = true;
    app.quit();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
