const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createBackend } = require('../electron/backend');

test('backend starts, persists a note, and stops before restart', {
  skip: !process.env.STICKYDESK_TEST_JAR && !process.env.STICKYDESK_TEST_RESOURCES,
  timeout: 120000
}, async () => {
  const userDataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'stickydesk-test-'));
  const options = {
    userDataPath,
    jarPath: process.env.STICKYDESK_TEST_JAR,
    resourcesPath: process.env.STICKYDESK_TEST_RESOURCES
  };
  let backend = createBackend(options);
  try {
    const firstUrl = await backend.start();
    const created = await fetch(firstUrl + '/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Lifecycle test', type: 'TEXT', color: '#FFF2AC' })
    });
    assert.equal(created.status, 201);
    const note = await created.json();
    await backend.stop();

    backend = createBackend(options);
    const secondUrl = await backend.start();
    const response = await fetch(secondUrl + '/api/notes');
    assert.equal(response.status, 200);
    const notes = await response.json();
    assert.ok(notes.some((item) => item.id === note.id));
  } finally {
    await backend.stop();
    // Only remove files created inside this test's temporary directory.
    for (const name of ['backend.log', 'stickydesk.db', 'stickydesk.db-wal',
      'stickydesk.db-shm', 'stickydesk.db-journal']) {
      const file = path.join(userDataPath, name);
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
    fs.rmdirSync(userDataPath);
  }
});
