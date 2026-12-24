/**
 * Pengaturan desktop di folder data pengguna: status "jalankan saat laptop
 * menyala" dan posisi jendela catatan.
 */
const fs = require('fs');
const path = require('path');

function createDesktopSettings(userDataPath) {
  const file = path.join(userDataPath, 'desktop-settings.json');
  let data = { autoStart: true, bounds: {} };
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    data = { ...data, ...saved, bounds: { ...saved.bounds } };
  } catch {
    // Belum ada file atau isinya rusak: pakai nilai bawaan.
  }

  function write() {
    try {
      fs.mkdirSync(userDataPath, { recursive: true });
      fs.writeFileSync(file, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('Pengaturan desktop gagal disimpan:', error.message);
    }
  }

  return {
    get autoStart() { return data.autoStart !== false; },
    set autoStart(value) { data.autoStart = Boolean(value); write(); },
    getBounds(noteId) { return data.bounds[noteId]; },
    setBounds(noteId, bounds) { data.bounds[noteId] = bounds; write(); }
  };
}

module.exports = { createDesktopSettings };
