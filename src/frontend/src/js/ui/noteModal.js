/**
 * Note Creation & Editing Modal
 *
 * Supports:
 * - Creating or editing Text Only and To-Do List notes
 * - Adding, editing, checking, and removing checklist items
 * - Optional deadline date and optional deadline time
 * - Pastel presets + full custom color picker
 * - Manual completion status toggle and Electron floating window shortcut
 */
(function (global) {
  'use strict';

  function openNoteModal({
    note = null,
    defaultDeadline = '',
    defaultType = 'text',
    onSave,
    onOpenFloating
  }) {
    const root = document.getElementById('modal-root');
    if (!root) return;

    const isEditing = Boolean(note);
    const presetColors = global.StickyDesk.MockData.STICKY_COLORS;

    const draft = {
      title: note ? note.title : '',
      type: note ? note.type : defaultType,
      content: note ? note.content : '',
      items: note ? JSON.parse(JSON.stringify(note.items || [])) : [],
      color: note ? (note.color || '#FFF2AC') : '#FFF2AC',
      deadline: note ? (note.deadline || '') : defaultDeadline,
      deadlineTime: note ? (note.deadlineTime || '') : '',
      completed: note ? Boolean(note.completed) : false
    };

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    backdrop.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-header" id="note-modal-header">
          <h2 class="modal-title">${isEditing ? 'Edit Sticky Note' : 'New Sticky Note'}</h2>
          <button type="button" class="modal-close-btn" aria-label="Close note editor">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <form id="note-modal-form" class="modal-body">
          <div class="form-field">
            <span class="form-label">Note Type</span>
            <div class="segmented-control" role="tablist" aria-label="Note type">
              <button type="button" class="segmented-btn" data-type="text">Text Only</button>
              <button type="button" class="segmented-btn" data-type="todo">To-Do List</button>
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" for="note-title-input">Title</label>
            <input id="note-title-input" class="form-input" type="text" placeholder="Note title (optional)" maxlength="100">
          </div>

          <div id="note-text-section" class="form-field">
            <label class="form-label" for="note-content-input">Content</label>
            <textarea id="note-content-input" class="form-textarea" placeholder="Write your note..."></textarea>
          </div>

          <div id="note-todo-section" class="form-field hidden">
            <span class="form-label">Checklist Items</span>
            <div class="todo-builder">
              <div id="todo-builder-list" class="todo-builder-list"></div>
              <div class="todo-add-row">
                <input id="todo-new-item-input" class="form-input" type="text" placeholder="Add a checklist item and press Enter...">
                <button id="todo-add-item-btn" type="button" class="btn btn-secondary">Add</button>
              </div>
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="note-deadline-input">Deadline (Optional)</label>
              <div class="deadline-inline">
                <input id="note-deadline-input" class="form-input" type="date">
                <button id="clear-deadline-btn" type="button" class="btn btn-ghost" style="padding:7px 9px;font-size:12px;">Clear</button>
              </div>
            </div>
            <div class="form-field">
              <label class="form-label" for="note-time-input">Time (Optional)</label>
              <input id="note-time-input" class="form-input" type="time">
            </div>
          </div>

          <div class="form-field">
            <span class="form-label">Sticky Note Color</span>
            <div id="note-color-picker" class="color-picker-row"></div>
          </div>

          ${isEditing ? `
          <label class="checkbox-inline">
            <input id="note-completed-checkbox" type="checkbox">
            <span>Mark note as Completed (appears gray in Notes)</span>
          </label>
          ` : ''}
        </form>
        <div class="modal-footer">
          ${isEditing ? `
            <button id="note-modal-float-btn" type="button" class="btn btn-ghost" title="Open independent floating note window">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              </svg>
              <span>Float</span>
            </button>
          ` : ''}
          <div class="modal-footer-right">
            <button id="note-modal-cancel" type="button" class="btn btn-secondary">Cancel</button>
            <button id="note-modal-save" type="submit" form="note-modal-form" class="btn btn-primary">${isEditing ? 'Save Changes' : 'Create Note'}</button>
          </div>
        </div>
      </div>
    `;

    const headerEl = backdrop.querySelector('#note-modal-header');
    const titleInput = backdrop.querySelector('#note-title-input');
    const contentInput = backdrop.querySelector('#note-content-input');
    const textSection = backdrop.querySelector('#note-text-section');
    const todoSection = backdrop.querySelector('#note-todo-section');
    const todoListEl = backdrop.querySelector('#todo-builder-list');
    const newItemInput = backdrop.querySelector('#todo-new-item-input');
    const addItemBtn = backdrop.querySelector('#todo-add-item-btn');
    const deadlineInput = backdrop.querySelector('#note-deadline-input');
    const timeInput = backdrop.querySelector('#note-time-input');
    const clearDeadlineBtn = backdrop.querySelector('#clear-deadline-btn');
    const colorPickerRow = backdrop.querySelector('#note-color-picker');
    const completedCheckbox = backdrop.querySelector('#note-completed-checkbox');
    const typeBtns = backdrop.querySelectorAll('[data-type]');

    titleInput.value = draft.title;
    contentInput.value = draft.content;
    deadlineInput.value = draft.deadline;
    timeInput.value = draft.deadlineTime;
    timeInput.disabled = !draft.deadline;
    if (completedCheckbox) completedCheckbox.checked = draft.completed;

    function syncHeaderTint() {
      const tint = draft.completed ? '#E4E2DC' : draft.color;
      headerEl.style.setProperty('--modal-tint', tint);
      const darkInk = !draft.completed && global.StickyDesk.NoteService.isDarkInkNeeded(tint);
      headerEl.classList.toggle('is-dark-ink', darkInk);
    }

    function syncTypeView() {
      typeBtns.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.type === draft.type);
      });
      textSection.classList.toggle('hidden', draft.type !== 'text');
      todoSection.classList.toggle('hidden', draft.type !== 'todo');
    }

    function renderChecklistItems() {
      todoListEl.innerHTML = '';
      draft.items.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'todo-builder-row';

        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = `todo-builder-check${item.done ? ' is-done' : ''}`;
        checkBtn.setAttribute('aria-label', 'Toggle checklist item');
        checkBtn.innerHTML = item.done
          ? '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>'
          : '';
        checkBtn.addEventListener('click', () => {
          draft.items[index].done = !draft.items[index].done;
          if (draft.items.length > 0) {
            draft.completed = draft.items.every((i) => i.done);
            if (completedCheckbox) completedCheckbox.checked = draft.completed;
            syncHeaderTint();
          }
          renderChecklistItems();
        });

        const input = document.createElement('input');
        input.type = 'text';
        input.className = `todo-builder-input${item.done ? ' is-done' : ''}`;
        input.value = item.text;
        input.placeholder = 'Checklist item...';
        input.addEventListener('input', (e) => {
          draft.items[index].text = e.target.value;
        });

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'todo-remove-btn';
        removeBtn.setAttribute('aria-label', 'Remove item');
        removeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
        removeBtn.addEventListener('click', () => {
          draft.items.splice(index, 1);
          if (draft.items.length > 0) {
            draft.completed = draft.items.every((i) => i.done);
            if (completedCheckbox) completedCheckbox.checked = draft.completed;
            syncHeaderTint();
          }
          renderChecklistItems();
        });

        row.appendChild(checkBtn);
        row.appendChild(input);
        row.appendChild(removeBtn);
        todoListEl.appendChild(row);
      });
    }

    function addChecklistItem() {
      const text = newItemInput.value.trim();
      if (!text) return;
      draft.items.push({
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        done: false
      });
      draft.completed = false;
      if (completedCheckbox) completedCheckbox.checked = false;
      newItemInput.value = '';
      syncHeaderTint();
      renderChecklistItems();
      newItemInput.focus();
    }

    function renderColorPicker() {
      colorPickerRow.innerHTML = '';
      const currentUpper = draft.color.toUpperCase();
      const isPreset = presetColors.some((c) => c.hex.toUpperCase() === currentUpper);

      for (const preset of presetColors) {
        const swatch = document.createElement('button');
        swatch.type = 'button';
        swatch.className = `swatch-btn${currentUpper === preset.hex.toUpperCase() ? ' is-selected' : ''}`;
        swatch.style.backgroundColor = preset.hex;
        swatch.title = preset.name;
        swatch.setAttribute('aria-label', `Select ${preset.name} sticky note color`);
        swatch.addEventListener('click', () => {
          draft.color = preset.hex;
          syncHeaderTint();
          renderColorPicker();
        });
        colorPickerRow.appendChild(swatch);
      }

      // Custom Color Picker
      const customLabel = document.createElement('label');
      customLabel.className = `custom-color-trigger${!isPreset ? ' is-selected' : ''}`;
      customLabel.title = 'Choose custom sticky note color';

      const preview = document.createElement('span');
      preview.className = 'custom-color-preview';
      if (!isPreset) {
        preview.style.background = draft.color;
      }

      const hexText = document.createElement('span');
      hexText.textContent = !isPreset ? draft.color.toUpperCase() : 'Custom';

      const nativeColor = document.createElement('input');
      nativeColor.type = 'color';
      nativeColor.className = 'custom-color-native';
      nativeColor.value = /^#[0-9A-F]{6}$/i.test(draft.color) ? draft.color : '#FFF2AC';
      nativeColor.setAttribute('aria-label', 'Custom sticky note color picker');
      nativeColor.addEventListener('input', (e) => {
        draft.color = e.target.value.toUpperCase();
        preview.style.background = draft.color;
        hexText.textContent = draft.color;
        customLabel.classList.add('is-selected');
        colorPickerRow.querySelectorAll('.swatch-btn').forEach((s) => s.classList.remove('is-selected'));
        syncHeaderTint();
      });

      customLabel.appendChild(preview);
      customLabel.appendChild(hexText);
      customLabel.appendChild(nativeColor);
      colorPickerRow.appendChild(customLabel);
    }

    const noteForm = backdrop.querySelector('#note-modal-form');

    function isEnterKey(e) {
      return e.key === 'Enter' || e.keyCode === 13;
    }

    // Prevent implicit Enter-to-submit on single-line inputs (keep Cmd/Ctrl+Enter to save)
    noteForm.addEventListener('keydown', (e) => {
      if (!isEnterKey(e)) return;
      if (e.metaKey || e.ctrlKey) {
        e.preventDefault();
        noteForm.requestSubmit();
        return;
      }
      if (e.target && e.target.tagName === 'INPUT') {
        e.preventDefault();
        if (e.target === newItemInput) {
          e.stopPropagation();
          addChecklistItem();
        } else if (e.target.classList.contains('todo-builder-input')) {
          newItemInput.focus();
        }
      }
    });

    noteForm.addEventListener('keypress', (e) => {
      if (isEnterKey(e) && e.target && e.target.tagName === 'INPUT') {
        e.preventDefault();
      }
    });

    typeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        draft.type = btn.dataset.type;
        syncTypeView();
      });
    });

    addItemBtn.addEventListener('click', addChecklistItem);

    deadlineInput.addEventListener('change', (e) => {
      draft.deadline = e.target.value;
      timeInput.disabled = !draft.deadline;
      if (!draft.deadline) {
        timeInput.value = '';
        draft.deadlineTime = '';
      }
    });

    timeInput.addEventListener('change', (e) => {
      draft.deadlineTime = e.target.value;
    });

    clearDeadlineBtn.addEventListener('click', () => {
      draft.deadline = '';
      draft.deadlineTime = '';
      deadlineInput.value = '';
      timeInput.value = '';
      timeInput.disabled = true;
    });

    if (completedCheckbox) {
      completedCheckbox.addEventListener('change', (e) => {
        draft.completed = e.target.checked;
        syncHeaderTint();
      });
    }

    function close() {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
    }

    let saving = false;
    async function saveThenClose(save) {
      if (saving) return;
      saving = true;
      // onSave mengembalikan false kalau gagal, supaya isian tidak hilang.
      if ((await save()) !== false) close();
      saving = false;
    }

    function onKey(e) {
      if (e.key === 'Escape') close();
    }

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    backdrop.querySelector('.modal-close-btn').addEventListener('click', close);
    backdrop.querySelector('#note-modal-cancel').addEventListener('click', close);

    const floatBtn = backdrop.querySelector('#note-modal-float-btn');
    if (floatBtn && note && typeof onOpenFloating === 'function') {
      floatBtn.addEventListener('click', () => {
        onOpenFloating(note);
      });
    }

    backdrop.querySelector('#note-modal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      // Commit pending text in the quick-add input if the user forgot to click Add
      if (draft.type === 'todo' && newItemInput.value.trim()) {
        draft.items.push({
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          text: newItemInput.value.trim(),
          done: false
        });
      }

      const title = titleInput.value.trim();
      const content = contentInput.value.trim();
      const validItems = draft.items.filter((i) => String(i.text || '').trim().length > 0);

      if (!title && draft.type === 'text' && !content) {
        global.StickyDesk.Feedback.showToast('Please enter a title or note content.');
        titleInput.focus();
        return;
      }

      if (!title && draft.type === 'todo' && validItems.length === 0) {
        global.StickyDesk.Feedback.showToast('Please enter a title or at least one checklist item.');
        newItemInput.focus();
        return;
      }

      const payload = {
        title,
        type: draft.type,
        content,
        items: validItems,
        color: draft.color,
        deadline: draft.deadline || null,
        deadlineTime: draft.deadline ? (timeInput.value || '') : '',
        completed: draft.completed
      };

      saveThenClose(() => onSave?.(payload));
    });

    syncTypeView();
    renderChecklistItems();
    renderColorPicker();
    syncHeaderTint();

    document.addEventListener('keydown', onKey);
    root.appendChild(backdrop);
    titleInput.focus();
  }

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.NoteModal = { openNoteModal };
})(window);
