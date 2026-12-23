/**
 * Floating Sticky Note Window Controller
 *
 * Powers `floating-note.html` when opened as an independent Electron BrowserWindow
 * (or inspected standalone in a browser tab). Syncs edits back to NoteService
 * and broadcasts changes via ElectronBridge.
 */
(function (global) {
  'use strict';

  function getQueryNoteId() {
    const params = new URLSearchParams(global.location.search);
    return params.get('noteId');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const { NoteService, MockData, ElectronBridge, StorageRepository } = global.StickyDesk;

    const shell = document.getElementById('floating-shell');
    const bodyEl = document.getElementById('float-body');
    const pinBtn = document.getElementById('float-pin-btn');
    const colorBtn = document.getElementById('float-color-btn');
    const colorPopover = document.getElementById('float-color-popover');
    const completeBtn = document.getElementById('float-complete-btn');
    const closeBtn = document.getElementById('float-close-btn');
    const deadlineLabel = document.getElementById('float-deadline-label');
    const noteSwitcher = document.getElementById('float-note-switcher');
    const runtimeLabel = document.getElementById('float-runtime-label');

    runtimeLabel.textContent = ElectronBridge.isElectron()
      ? 'Desktop Sticky'
      : 'Floating Note (IPC Template)';

    let activeNoteId = getQueryNoteId();

    function resolveActiveNote() {
      const activeNotes = NoteService.getActiveNotes();
      if (activeNotes.length === 0) return null;

      let note = activeNoteId
        ? activeNotes.find((n) => n.id === activeNoteId)
        : null;

      if (!note) {
        note = activeNotes.find((n) => n.alwaysOnTop) || activeNotes[0];
        activeNoteId = note.id;
      }
      return note;
    }

    function syncAndBroadcast(noteId) {
      ElectronBridge.broadcastNoteSync({ noteId, source: 'floating-window' });
    }

    function showStatus(message) {
      runtimeLabel.textContent = message;
      runtimeLabel.title = message;
    }

    // Jendela lain diberi tahu setelah data benar-benar tersimpan.
    async function persist(noteId, operation) {
      try {
        await operation;
        showStatus('Desktop Sticky');
        syncAndBroadcast(noteId);
      } catch (error) {
        // Teks yang diketik dibiarkan; perubahan berikutnya mencoba lagi.
        showStatus(`Belum tersimpan: ${error.message}`);
      }
    }

    async function reload() {
      try {
        await StorageRepository.load();
        render();
      } catch (error) {
        showStatus(error.message);
      }
    }

    function renderColorPopover(note) {
      colorPopover.innerHTML = '';
      for (const preset of MockData.STICKY_COLORS) {
        const swatch = document.createElement('button');
        swatch.type = 'button';
        swatch.className = `swatch-btn${note.color.toUpperCase() === preset.hex.toUpperCase() ? ' is-selected' : ''}`;
        swatch.style.width = '22px';
        swatch.style.height = '22px';
        swatch.style.backgroundColor = preset.hex;
        swatch.title = preset.name;
        swatch.addEventListener('click', () => {
          persist(note.id, NoteService.updateNote(note.id, { color: preset.hex }));
          colorPopover.classList.add('hidden');
          render();
        });
        colorPopover.appendChild(swatch);
      }

      const customInput = document.createElement('input');
      customInput.type = 'color';
      customInput.value = note.color || '#FFF2AC';
      customInput.title = 'Custom color';
      customInput.style.cssText = 'width:24px;height:24px;border:none;background:none;padding:0;cursor:pointer;';
      customInput.addEventListener('input', (e) => {
        persist(note.id, NoteService.updateNote(note.id, { color: e.target.value.toUpperCase() }));
        render();
      });
      colorPopover.appendChild(customInput);
    }

    function renderNoteSwitcher(currentNote) {
      const activeNotes = NoteService.getActiveNotes();
      noteSwitcher.innerHTML = '';
      for (const n of activeNotes) {
        const opt = document.createElement('option');
        opt.value = n.id;
        opt.textContent = n.title || (n.type === 'todo' ? 'Checklist' : 'Untitled Note');
        if (currentNote && n.id === currentNote.id) opt.selected = true;
        noteSwitcher.appendChild(opt);
      }
    }

    function render() {
      const note = resolveActiveNote();
      renderNoteSwitcher(note);

      if (!note) {
        shell.classList.remove('is-completed', 'is-dark-ink');
        shell.style.setProperty('--float-bg', '#FFF2AC');
        bodyEl.innerHTML = '<p style="font-size:13px;opacity:0.7;">No active sticky notes available.</p>';
        deadlineLabel.textContent = '';
        return;
      }

      shell.classList.toggle('is-completed', Boolean(note.completed));
      if (!note.completed) {
        shell.style.setProperty('--float-bg', note.color || '#FFF2AC');
        shell.classList.toggle('is-dark-ink', NoteService.isDarkInkNeeded(note.color));
      } else {
        shell.classList.remove('is-dark-ink');
      }

      pinBtn.classList.toggle('is-pinned', Boolean(note.alwaysOnTop));
      pinBtn.setAttribute('aria-pressed', String(Boolean(note.alwaysOnTop)));
      pinBtn.title = note.alwaysOnTop ? 'Always on Top: ON' : 'Always on Top: OFF';
      completeBtn.title = note.completed ? 'Mark as Undone' : 'Mark as Completed';

      deadlineLabel.textContent = note.deadline
        ? `Due ${note.deadline}${note.deadlineTime ? ' ' + note.deadlineTime : ''}`
        : 'No deadline';

      renderColorPopover(note);

      bodyEl.innerHTML = '';

      const titleInput = document.createElement('input');
      titleInput.type = 'text';
      titleInput.className = 'floating-title-input';
      titleInput.placeholder = 'Note title...';
      titleInput.value = note.title || '';
      titleInput.addEventListener('input', (e) => {
        persist(note.id, NoteService.updateNote(note.id, { title: e.target.value }));
      });
      bodyEl.appendChild(titleInput);

      if (note.type === 'todo') {
        const list = document.createElement('ul');
        list.className = 'floating-checklist';

        for (const item of note.items || []) {
          const li = document.createElement('li');
          li.className = `note-check-item${item.done ? ' is-done' : ''}`;

          const checkBtn = document.createElement('button');
          checkBtn.type = 'button';
          checkBtn.className = 'note-check-toggle';
          checkBtn.innerHTML = item.done
            ? '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>'
            : '';

          const textSpan = document.createElement('span');
          textSpan.className = 'note-check-text';
          textSpan.textContent = item.text;

          const toggle = () => {
            persist(note.id, NoteService.toggleTodoItem(note.id, item.id));
            render();
          };

          checkBtn.addEventListener('click', toggle);
          textSpan.addEventListener('click', toggle);
          li.appendChild(checkBtn);
          li.appendChild(textSpan);
          list.appendChild(li);
        }

        const addRow = document.createElement('form');
        addRow.className = 'floating-add-item';
        const addInput = document.createElement('input');
        addInput.type = 'text';
        addInput.className = 'floating-add-input';
        addInput.placeholder = '+ Add checklist item...';
        addRow.addEventListener('submit', (e) => {
          e.preventDefault();
          const text = addInput.value.trim();
          if (!text) return;
          const fresh = NoteService.getNoteById(note.id);
          const nextItems = [...(fresh.items || []), {
            id: `item-${Date.now()}`,
            text,
            done: false
          }];
          persist(note.id, NoteService.updateNote(note.id, { items: nextItems }));
          render();
        });
        addRow.appendChild(addInput);

        bodyEl.appendChild(list);
        bodyEl.appendChild(addRow);
      } else {
        const textarea = document.createElement('textarea');
        textarea.className = 'floating-textarea';
        textarea.placeholder = 'Write your sticky note...';
        textarea.value = note.content || '';
        textarea.addEventListener('input', (e) => {
          persist(note.id, NoteService.updateNote(note.id, { content: e.target.value }));
        });
        bodyEl.appendChild(textarea);
      }
    }

    pinBtn.addEventListener('click', async () => {
      const note = resolveActiveNote();
      if (!note) return;
      const nextPinned = !note.alwaysOnTop;
      persist(note.id, NoteService.updateNote(note.id, { alwaysOnTop: nextPinned }));
      render();
      await ElectronBridge.setAlwaysOnTop(note.id, nextPinned);
    });

    colorBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      colorPopover.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (!colorPopover.contains(e.target) && e.target !== colorBtn) {
        colorPopover.classList.add('hidden');
      }
    });

    completeBtn.addEventListener('click', () => {
      const note = resolveActiveNote();
      if (!note) return;
      persist(note.id, NoteService.toggleComplete(note.id));
      render();
    });

    closeBtn.addEventListener('click', async () => {
      const note = resolveActiveNote();
      if (ElectronBridge.isElectron() && note) {
        await ElectronBridge.closeFloatingNote(note.id);
      } else {
        global.close();
      }
    });

    noteSwitcher.addEventListener('change', (e) => {
      activeNoteId = e.target.value;
      render();
    });

    ElectronBridge.onNoteSynced(() => {
      reload();
    });

    reload();
  });
})(window);
