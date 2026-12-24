/**
 * StickyDesk Electron Main Process
 *
 * Manages:
 * - Main desktop application window
 * - Independent frameless floating sticky note windows
 * - Always-on-top state per floating note window
 * - Cross-window state synchronization via IPC
 * - System tray: the app keeps running after its windows are closed
 * - Start at Windows sign-in and reopen pinned notes
 */
const path = require('path');
const { app, BrowserWindow, dialog, ipcMain, Menu, screen, Tray } = require('electron');
const { apiRequest, setBackendUrl } = require('./apiProxy');
const { createBackend } = require('./backend');
const { createDesktopSettings } = require('./desktopSettings');

// Argumen ini hanya dipakai saat dijalankan otomatis oleh Windows.
const HIDDEN_ARG = '--hidden';
const ICON_PATH = path.join(__dirname, '../build', process.platform === 'win32' ? 'icon.ico' : 'icon.png');
const LOGIN_ITEM = { name: 'StickyDesk', args: [HIDDEN_ARG] };

let mainWindow = null;
let backend = null;
let quitting = false;
let shutdownComplete = false;
let tray = null;
let settings = null;
let ready = false;
let showMainWhenReady = false;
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

  // Floating note sengaja dibiarkan terbuka saat jendela utama ditutup.
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function showMainWindow() {
  if (!ready) {
    showMainWhenReady = true;
    return;
  }
  if (!mainWindow) {
    createMainWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

// Posisi lama hanya dipakai kalau masih terlihat di layar yang tersambung.
function visibleBounds(bounds) {
  if (!bounds) return {};
  const visible = screen.getAllDisplays().some(({ workArea }) =>
    bounds.x < workArea.x + workArea.width - 40 &&
    bounds.x + bounds.width > workArea.x + 40 &&
    bounds.y >= workArea.y - 10 &&
    bounds.y < workArea.y + workArea.height - 40);
  return visible ? bounds : { width: bounds.width, height: bounds.height };
}

function rememberBounds(win, noteId) {
  let timer = null;
  const save = () => {
    clearTimeout(timer);
    timer = null;
    settings.setBounds(noteId, win.getBounds());
  };
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(save, 400);
  };
  win.on('move', schedule);
  win.on('resize', schedule);
  win.on('close', () => {
    if (timer) save();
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
    ...visibleBounds(settings.getBounds(noteId)),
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
  rememberBounds(win, noteId);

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

async function openPinnedNotes() {
  const response = await apiRequest({ method: 'GET', path: '/api/notes' });
  if (!response.ok) {
    console.error('Catatan pin gagal dimuat:', response.error);
    return;
  }
  for (const note of response.data || []) {
    if (note.alwaysOnTop) createFloatingNoteWindow({ noteId: note.id, alwaysOnTop: true });
  }
}

// Di Windows, hanya aplikasi terpasang yang didaftarkan. Saat `npm start`,
// yang terdaftar justru electron.exe tanpa aplikasinya.
function canAutoStart() {
  return app.isPackaged && process.platform === 'win32';
}

function applyAutoStart() {
  if (!canAutoStart()) return;
  const registered = app.getLoginItemSettings(LOGIN_ITEM).openAtLogin;
  // Tidak menulis ulang entri yang sudah ada, supaya pilihan "Disabled"
  // di Task Manager tidak tertimpa.
  if (registered !== settings.autoStart) {
    app.setLoginItemSettings({ ...LOGIN_ITEM, openAtLogin: settings.autoStart });
  }
}

function createTray() {
  tray = new Tray(ICON_PATH);
  tray.setToolTip('StickyDesk');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Buka StickyDesk', click: showMainWindow },
    { label: 'Tampilkan catatan yang di-pin', click: () => openPinnedNotes() },
    { type: 'separator' },
    {
      label: 'Jalankan saat laptop menyala',
      type: 'checkbox',
      checked: settings.autoStart,
      enabled: canAutoStart(),
      click: (item) => {
        settings.autoStart = item.checked;
        applyAutoStart();
      }
    },
    { type: 'separator' },
    { label: 'Keluar', click: () => app.quit() }
  ]));
  tray.on('click', showMainWindow);
}

// Jendela pengirim bisa sudah berpindah ke catatan lain lewat "Switch note".
function floatingWindowFor(sender, noteId) {
  const own = [...floatingWindows.values()]
    .find((win) => !win.isDestroyed() && win.webContents === sender);
  return own || floatingWindows.get(noteId);
}

function registerIpcHandlers() {
  ipcMain.handle('stickydesk:api', (_event, request) => apiRequest(request));

  ipcMain.handle('stickydesk:open-floating-note', (_event, payload) => {
    return createFloatingNoteWindow(payload || {});
  });

  ipcMain.handle('stickydesk:close-floating-note', (event, { noteId } = {}) => {
    const win = floatingWindowFor(event.sender, noteId);
    if (win && !win.isDestroyed()) {
      win.close();
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle('stickydesk:set-always-on-top', (event, { noteId, alwaysOnTop } = {}) => {
    const win = floatingWindowFor(event.sender, noteId);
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
  app.on('second-instance', (_event, argv) => {
    if (!argv.includes(HIDDEN_ARG)) showMainWindow();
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
      settings = createDesktopSettings(app.getPath('userData'));
      ready = true;
      createTray();
      applyAutoStart();
      if (showMainWhenReady || !process.argv.includes(HIDDEN_ARG)) createMainWindow();
      await openPinnedNotes();

      app.on('activate', showMainWindow);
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

// Aplikasi tetap hidup di system tray; keluar lewat menu tray "Keluar".
app.on('window-all-closed', () => {});
