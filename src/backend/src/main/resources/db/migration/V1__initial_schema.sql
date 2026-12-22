-- Aktifkan foreign key pada setiap koneksi SQLite yang digunakan aplikasi.
PRAGMA foreign_keys = ON;

-- Satu baris mewakili satu sticky note.
-- Tanggal dan waktu disimpan sebagai teks dalam format ISO.
CREATE TABLE notes (
    id            TEXT PRIMARY KEY NOT NULL,
    title         TEXT NOT NULL DEFAULT '',
    content       TEXT NOT NULL DEFAULT '',
    type          TEXT NOT NULL CHECK (type IN ('TEXT', 'TODO')),
    color         TEXT NOT NULL DEFAULT '#FFF2AC',
    completed     INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
    deadline      TEXT,
    deadline_time TEXT,
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL,
    deleted_at    TEXT,
    CHECK (deadline_time IS NULL OR deadline IS NOT NULL)
);

-- Satu note TODO dapat memiliki banyak item checklist.
-- position menyimpan urutan item dalam note.
CREATE TABLE checklist_items (
    id       TEXT PRIMARY KEY NOT NULL,
    note_id  TEXT NOT NULL,
    text     TEXT NOT NULL,
    done     INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
    position INTEGER NOT NULL CHECK (position >= 0),
    FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE
);

-- Event mandiri hanya muncul di Calendar.
-- Task dengan deadline tetap di tabel notes.
CREATE TABLE calendar_events (
    id          TEXT PRIMARY KEY NOT NULL,
    title       TEXT NOT NULL,
    date        TEXT NOT NULL,
    start_time  TEXT,
    end_time    TEXT,
    all_day     INTEGER NOT NULL DEFAULT 0 CHECK (all_day IN (0, 1)),
    location    TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    color       TEXT NOT NULL DEFAULT '#4D6A88',
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
);

-- Index membantu pencarian berdasarkan deadline, note, dan tanggal event.
CREATE INDEX idx_notes_deadline ON notes(deadline) WHERE deleted_at IS NULL;
CREATE INDEX idx_checklist_note_position ON checklist_items(note_id, position);
CREATE INDEX idx_calendar_events_date ON calendar_events(date);
