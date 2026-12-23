/**
 * Calendar Creation & Event Editor Modal
 *
 * Allows creating either:
 * 1. Task (Sticky Note with deadline) -> saved in NoteService so it appears in both Notes & Calendar.
 * 2. Standalone Calendar Event -> saved in CalendarService so it appears only in Calendar.
 * Also supports editing or deleting an existing standalone Calendar Event.
 */
(function (global) {
  'use strict';

  function openCalendarItemModal({
    mode = 'create',
    initialKind = 'task',
    defaultDate = '',
    defaultTime = '',
    event = null,
    onSaveTask,
    onSaveEvent,
    onDeleteEvent
  }) {
    const root = document.getElementById('modal-root');
    if (!root) return;

    const isEditingEvent = mode === 'edit-event' && Boolean(event);
    const stickyColors = global.StickyDesk.MockData.STICKY_COLORS;
    const eventColors = global.StickyDesk.MockData.EVENT_COLORS;

    const state = {
      kind: isEditingEvent ? 'event' : initialKind,
      taskType: 'text',
      taskItems: [],
      taskColor: '#FFF2AC',
      eventColor: event ? (event.color || '#4D6A88') : '#4D6A88',
      allDay: event ? Boolean(event.allDay) : !defaultTime
    };

    const todayIso = global.StickyDesk.CalendarService.toIsoDateString(new Date());
    const initialDate = event ? event.date : (defaultDate || todayIso);
    const initialStartTime = event ? (event.startTime || '') : (defaultTime || '09:00');
    const initialEndTime = event ? (event.endTime || '') : computeDefaultEndTime(initialStartTime);

    function computeDefaultEndTime(start) {
      if (!start || !start.includes(':')) return '10:00';
      const [hh, mm] = start.split(':').map(Number);
      const nextHour = (hh + 1) % 24;
      return `${String(nextHour).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    backdrop.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-header">
          <h2 class="modal-title">${isEditingEvent ? 'Edit Calendar Event' : 'Add to Calendar'}</h2>
          <button type="button" class="modal-close-btn" aria-label="Close calendar modal">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <form id="cal-modal-form" class="modal-body">
          ${!isEditingEvent ? `
          <div class="form-field">
            <span class="form-label">Item Kind</span>
            <div class="segmented-control" role="tablist" aria-label="Calendar item kind">
              <button type="button" class="segmented-btn" data-kind="task">Task (Sticky Note)</button>
              <button type="button" class="segmented-btn" data-kind="event">Calendar Event</button>
            </div>
            <span id="cal-kind-hint" style="font-size:12px;color:var(--text-muted);"></span>
          </div>
          ` : ''}

          <div class="form-field">
            <label class="form-label" for="cal-title-input">Title</label>
            <input id="cal-title-input" class="form-input" type="text" placeholder="What needs to happen?" maxlength="100" required>
          </div>

          <!-- Task-specific fields -->
          <div id="cal-task-fields" class="form-field" style="gap:11px;">
            <div class="form-field">
              <span class="form-label">Task Format</span>
              <div class="segmented-control">
                <button type="button" class="segmented-btn is-active" data-task-type="text">Text Only</button>
                <button type="button" class="segmented-btn" data-task-type="todo">To-Do List</button>
              </div>
            </div>

            <div id="cal-task-text-wrap" class="form-field">
              <label class="form-label" for="cal-task-body-input">Notes</label>
              <textarea id="cal-task-body-input" class="form-textarea" style="min-height:72px;" placeholder="Optional task details..."></textarea>
            </div>

            <div id="cal-task-todo-wrap" class="form-field hidden">
              <span class="form-label">Checklist Items</span>
              <div class="todo-builder">
                <div id="cal-todo-list" class="todo-builder-list"></div>
                <div class="todo-add-row">
                  <input id="cal-todo-input" class="form-input" type="text" placeholder="Add checklist item...">
                  <button id="cal-todo-add-btn" type="button" class="btn btn-secondary">Add</button>
                </div>
              </div>
            </div>

            <div class="form-row-2">
              <div class="form-field">
                <label class="form-label" for="cal-task-date">Deadline Date</label>
                <input id="cal-task-date" class="form-input" type="date" required>
              </div>
              <div class="form-field">
                <label class="form-label" for="cal-task-time">Deadline Time (Optional)</label>
                <input id="cal-task-time" class="form-input" type="time">
              </div>
            </div>

            <div class="form-field">
              <span class="form-label">Sticky Note Color</span>
              <div id="cal-task-colors" class="color-picker-row"></div>
            </div>
          </div>

          <!-- Event-specific fields -->
          <div id="cal-event-fields" class="form-field hidden" style="gap:11px;">
            <div class="form-row-2">
              <div class="form-field">
                <label class="form-label" for="cal-event-date">Date</label>
                <input id="cal-event-date" class="form-input" type="date" required>
              </div>
              <div class="form-field" style="justify-content:flex-end;">
                <label class="checkbox-inline" style="padding-bottom:8px;">
                  <input id="cal-event-allday" type="checkbox">
                  <span>All-day event</span>
                </label>
              </div>
            </div>

            <div id="cal-event-times" class="form-row-2">
              <div class="form-field">
                <label class="form-label" for="cal-event-start">Start Time</label>
                <input id="cal-event-start" class="form-input" type="time">
              </div>
              <div class="form-field">
                <label class="form-label" for="cal-event-end">End Time</label>
                <input id="cal-event-end" class="form-input" type="time">
              </div>
            </div>

            <div class="form-field">
              <label class="form-label" for="cal-event-location">Location (Optional)</label>
              <input id="cal-event-location" class="form-input" type="text" placeholder="Room, desk, or meeting link">
            </div>

            <div class="form-field">
              <label class="form-label" for="cal-event-notes">Event Notes (Optional)</label>
              <textarea id="cal-event-notes" class="form-textarea" style="min-height:56px;" placeholder="Agenda or details..."></textarea>
            </div>

            <div class="form-field">
              <span class="form-label">Event Accent Tag</span>
              <div id="cal-event-colors" class="color-picker-row"></div>
            </div>
          </div>
        </form>

        <div class="modal-footer">
          ${isEditingEvent ? `
            <button id="cal-delete-event-btn" type="button" class="btn btn-danger-ghost">Delete Event</button>
          ` : ''}
          <div class="modal-footer-right">
            <button id="cal-cancel-btn" type="button" class="btn btn-secondary">Cancel</button>
            <button type="submit" form="cal-modal-form" class="btn btn-primary">${isEditingEvent ? 'Save Event' : 'Save'}</button>
          </div>
        </div>
      </div>
    `;

    const titleInput = backdrop.querySelector('#cal-title-input');
    const kindBtns = backdrop.querySelectorAll('[data-kind]');
    const kindHint = backdrop.querySelector('#cal-kind-hint');
    const taskFields = backdrop.querySelector('#cal-task-fields');
    const eventFields = backdrop.querySelector('#cal-event-fields');

    // Task refs
    const taskTypeBtns = backdrop.querySelectorAll('[data-task-type]');
    const taskTextWrap = backdrop.querySelector('#cal-task-text-wrap');
    const taskTodoWrap = backdrop.querySelector('#cal-task-todo-wrap');
    const taskBodyInput = backdrop.querySelector('#cal-task-body-input');
    const calTodoList = backdrop.querySelector('#cal-todo-list');
    const calTodoInput = backdrop.querySelector('#cal-todo-input');
    const calTodoAddBtn = backdrop.querySelector('#cal-todo-add-btn');
    const taskDateInput = backdrop.querySelector('#cal-task-date');
    const taskTimeInput = backdrop.querySelector('#cal-task-time');
    const taskColorsRow = backdrop.querySelector('#cal-task-colors');

    // Event refs
    const eventDateInput = backdrop.querySelector('#cal-event-date');
    const eventAllDayCheck = backdrop.querySelector('#cal-event-allday');
    const eventTimesRow = backdrop.querySelector('#cal-event-times');
    const eventStartInput = backdrop.querySelector('#cal-event-start');
    const eventEndInput = backdrop.querySelector('#cal-event-end');
    const eventLocationInput = backdrop.querySelector('#cal-event-location');
    const eventNotesInput = backdrop.querySelector('#cal-event-notes');
    const eventColorsRow = backdrop.querySelector('#cal-event-colors');

    titleInput.value = event ? event.title : '';
    taskDateInput.value = initialDate;
    taskTimeInput.value = defaultTime || '';
    eventDateInput.value = initialDate;
    eventAllDayCheck.checked = state.allDay;
    eventStartInput.value = initialStartTime;
    eventEndInput.value = initialEndTime;
    eventLocationInput.value = event ? (event.location || '') : '';
    eventNotesInput.value = event ? (event.notes || '') : '';

    function syncKindView() {
      kindBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.kind === state.kind));
      const isTask = state.kind === 'task';
      taskFields.classList.toggle('hidden', !isTask);
      eventFields.classList.toggle('hidden', isTask);
      taskDateInput.required = isTask;
      eventDateInput.required = !isTask;
      if (kindHint) {
        kindHint.textContent = isTask
          ? 'Saved as a Sticky Note with a deadline — appears in both Notes and Calendar.'
          : 'Standalone schedule item — appears only in Calendar.';
      }
    }

    function syncTaskTypeView() {
      taskTypeBtns.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.taskType === state.taskType));
      taskTextWrap.classList.toggle('hidden', state.taskType !== 'text');
      taskTodoWrap.classList.toggle('hidden', state.taskType !== 'todo');
    }

    function syncEventAllDay() {
      eventTimesRow.classList.toggle('hidden', state.allDay);
    }

    function renderTodoItems() {
      calTodoList.innerHTML = '';
      state.taskItems.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'todo-builder-row';

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'todo-builder-input';
        input.value = item.text;
        input.addEventListener('input', (e) => {
          state.taskItems[index].text = e.target.value;
        });

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'todo-remove-btn';
        removeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
        removeBtn.addEventListener('click', () => {
          state.taskItems.splice(index, 1);
          renderTodoItems();
        });

        row.appendChild(input);
        row.appendChild(removeBtn);
        calTodoList.appendChild(row);
      });
    }

    function addTodoItem() {
      const text = calTodoInput.value.trim();
      if (!text) return;
      state.taskItems.push({
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        done: false
      });
      calTodoInput.value = '';
      renderTodoItems();
      calTodoInput.focus();
    }

    function renderTaskColorPicker() {
      taskColorsRow.innerHTML = '';
      const upper = state.taskColor.toUpperCase();
      const isPreset = stickyColors.some((c) => c.hex.toUpperCase() === upper);

      for (const preset of stickyColors) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `swatch-btn${upper === preset.hex.toUpperCase() ? ' is-selected' : ''}`;
        btn.style.backgroundColor = preset.hex;
        btn.title = preset.name;
        btn.addEventListener('click', () => {
          state.taskColor = preset.hex;
          renderTaskColorPicker();
        });
        taskColorsRow.appendChild(btn);
      }

      const customLabel = document.createElement('label');
      customLabel.className = `custom-color-trigger${!isPreset ? ' is-selected' : ''}`;
      const preview = document.createElement('span');
      preview.className = 'custom-color-preview';
      if (!isPreset) preview.style.background = state.taskColor;
      const text = document.createElement('span');
      text.textContent = !isPreset ? state.taskColor.toUpperCase() : 'Custom';
      const native = document.createElement('input');
      native.type = 'color';
      native.className = 'custom-color-native';
      native.value = state.taskColor;
      native.addEventListener('input', (e) => {
        state.taskColor = e.target.value.toUpperCase();
        renderTaskColorPicker();
      });
      customLabel.appendChild(preview);
      customLabel.appendChild(text);
      customLabel.appendChild(native);
      taskColorsRow.appendChild(customLabel);
    }

    function renderEventColorPicker() {
      eventColorsRow.innerHTML = '';
      for (const preset of eventColors) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `swatch-btn${state.eventColor.toUpperCase() === preset.hex.toUpperCase() ? ' is-selected' : ''}`;
        btn.style.backgroundColor = preset.hex;
        btn.title = preset.name;
        btn.addEventListener('click', () => {
          state.eventColor = preset.hex;
          renderEventColorPicker();
        });
        eventColorsRow.appendChild(btn);
      }
    }

    const calForm = backdrop.querySelector('#cal-modal-form');

    function isEnterKey(e) {
      return e.key === 'Enter' || e.keyCode === 13;
    }

    calForm.addEventListener('keydown', (e) => {
      if (!isEnterKey(e)) return;
      if (e.metaKey || e.ctrlKey) {
        e.preventDefault();
        calForm.requestSubmit();
        return;
      }
      if (e.target && e.target.tagName === 'INPUT') {
        e.preventDefault();
        if (e.target === calTodoInput) {
          e.stopPropagation();
          addTodoItem();
        } else if (e.target.classList.contains('todo-builder-input')) {
          calTodoInput.focus();
        }
      }
    });

    calForm.addEventListener('keypress', (e) => {
      if (isEnterKey(e) && e.target && e.target.tagName === 'INPUT') {
        e.preventDefault();
      }
    });

    kindBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.kind = btn.dataset.kind;
        syncKindView();
      });
    });

    taskTypeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.taskType = btn.dataset.taskType;
        syncTaskTypeView();
      });
    });

    calTodoAddBtn.addEventListener('click', addTodoItem);

    eventAllDayCheck.addEventListener('change', (e) => {
      state.allDay = e.target.checked;
      syncEventAllDay();
    });

    function close() {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
    }

    let saving = false;
    async function saveThenClose(save) {
      if (saving) return;
      saving = true;
      // Kembalian false berarti gagal disimpan, supaya isian tidak hilang.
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
    backdrop.querySelector('#cal-cancel-btn').addEventListener('click', close);

    const deleteEventBtn = backdrop.querySelector('#cal-delete-event-btn');
    if (deleteEventBtn && event && typeof onDeleteEvent === 'function') {
      deleteEventBtn.addEventListener('click', () => {
        close();
        onDeleteEvent(event);
      });
    }

    backdrop.querySelector('#cal-modal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = titleInput.value.trim();
      if (!title) {
        titleInput.focus();
        return;
      }

      if (state.kind === 'task') {
        if (state.taskType === 'todo' && calTodoInput.value.trim()) {
          state.taskItems.push({
            id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            text: calTodoInput.value.trim(),
            done: false
          });
        }
        const taskPayload = {
          title,
          type: state.taskType,
          content: taskBodyInput.value.trim(),
          items: state.taskItems,
          color: state.taskColor,
          deadline: taskDateInput.value,
          deadlineTime: taskTimeInput.value || ''
        };
        saveThenClose(() => onSaveTask?.(taskPayload));
      } else {
        const eventPayload = {
          title,
          date: eventDateInput.value,
          allDay: state.allDay,
          startTime: state.allDay ? '' : (eventStartInput.value || '09:00'),
          endTime: state.allDay ? '' : (eventEndInput.value || '10:00'),
          location: eventLocationInput.value.trim(),
          notes: eventNotesInput.value.trim(),
          color: state.eventColor
        };
        saveThenClose(() => onSaveEvent?.(eventPayload, event ? event.id : null));
      }
    });

    syncKindView();
    syncTaskTypeView();
    syncEventAllDay();
    renderTaskColorPicker();
    renderEventColorPicker();

    document.addEventListener('keydown', onKey);
    root.appendChild(backdrop);
    titleInput.focus();
  }

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.EventModal = { openCalendarItemModal };
})(window);
