/**
 * Calendar Page View
 *
 * Supports Monthly, Weekly, and Daily views.
 * - Displays active Note tasks based on their deadlines
 * - Displays standalone Calendar events with clear visual distinction
 * - Syncs completion toggles directly back to NoteService
 */
(function (global) {
  'use strict';

  const WEEKDAYS_MON_FIRST = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const START_HOUR = 6;
  const END_HOUR = 22;

  function addDays(date, days) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return d;
  }

  function getMondayOfWeek(date) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
    const day = d.getDay(); // 0=Sun, 1=Mon
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return d;
  }

  function formatHourLabel(hour) {
    return `${String(hour).padStart(2, '0')}:00`;
  }

  function createCalItemChip(item, handlers, compact = false) {
    const chip = document.createElement('div');
    chip.className = `cal-item ${item.kind === 'task' ? 'is-task' : 'is-event'}`;
    chip.setAttribute('role', 'button');
    chip.tabIndex = 0;

    if (item.kind === 'task') {
      if (item.completed) {
        chip.classList.add('is-completed');
      } else {
        chip.style.setProperty('--task-bg', item.color || '#FFF2AC');
        if (global.StickyDesk.NoteService.isDarkInkNeeded(item.color)) {
          chip.style.setProperty('--task-ink', '#F7F5F0');
        }
      }

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'cal-task-check';
      checkBtn.setAttribute('aria-label', `${item.completed ? 'Mark undone' : 'Complete'} task ${item.title}`);
      checkBtn.innerHTML = item.completed
        ? '<svg viewBox="0 0 24 24" width="9" height="9" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>'
        : '';

      checkBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        handlers.onToggleTaskComplete(item.note.id);
      });

      chip.appendChild(checkBtn);

      if (!compact && item.time) {
        const timeEl = document.createElement('span');
        timeEl.className = 'cal-item-time';
        timeEl.textContent = item.time;
        chip.appendChild(timeEl);
      }

      const titleEl = document.createElement('span');
      titleEl.className = 'cal-item-title';
      titleEl.textContent = item.title;
      chip.appendChild(titleEl);

      chip.title = `Task (Note): ${item.title}${item.time ? ' · ' + item.time : ''}`;
      chip.addEventListener('click', () => handlers.onEditTaskNote(item.note));
      chip.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlers.onEditTaskNote(item.note);
        }
      });
    } else {
      chip.style.setProperty('--event-color', item.color || '#4D6A88');

      if (item.time) {
        const timeEl = document.createElement('span');
        timeEl.className = 'cal-item-time';
        timeEl.textContent = item.time;
        chip.appendChild(timeEl);
      }

      const titleEl = document.createElement('span');
      titleEl.className = 'cal-item-title';
      titleEl.textContent = item.title;
      chip.appendChild(titleEl);

      chip.title = `Event: ${item.title}${item.time ? ' · ' + item.time + (item.endTime ? '–' + item.endTime : '') : ' · All day'}`;
      chip.addEventListener('click', () => handlers.onEditEvent(item.event));
      chip.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlers.onEditEvent(item.event);
        }
      });
    }

    return chip;
  }

  function renderMonthlyView(container, anchorDate, todayIso, handlers) {
    const shell = document.createElement('div');
    shell.className = 'month-shell';

    const weekdaysRow = document.createElement('div');
    weekdaysRow.className = 'month-weekdays';
    for (const wd of WEEKDAYS_MON_FIRST) {
      const cell = document.createElement('div');
      cell.className = 'month-weekday-cell';
      cell.textContent = wd;
      weekdaysRow.appendChild(cell);
    }
    shell.appendChild(weekdaysRow);

    const grid = document.createElement('div');
    grid.className = 'month-grid';

    const firstOfMonth = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1, 12, 0, 0, 0);
    const startDate = getMondayOfWeek(firstOfMonth);
    const totalCells = 42; // 6 clean weeks

    for (let i = 0; i < totalCells; i++) {
      const cellDate = addDays(startDate, i);
      const isoDate = global.StickyDesk.CalendarService.toIsoDateString(cellDate);
      const isOutside = cellDate.getMonth() !== anchorDate.getMonth();
      const isToday = isoDate === todayIso;

      const cell = document.createElement('div');
      cell.className = `month-day-cell${isOutside ? ' is-outside' : ''}${isToday ? ' is-today' : ''}`;

      const header = document.createElement('div');
      header.className = 'month-day-header';

      const dayNumBtn = document.createElement('button');
      dayNumBtn.type = 'button';
      dayNumBtn.className = 'month-day-num';
      dayNumBtn.textContent = String(cellDate.getDate());
      dayNumBtn.title = `View ${isoDate} in Daily view`;
      dayNumBtn.addEventListener('click', () => handlers.onOpenDayView(cellDate));

      const quickAddBtn = document.createElement('button');
      quickAddBtn.type = 'button';
      quickAddBtn.className = 'cell-quick-add';
      quickAddBtn.title = `Add task or event on ${isoDate}`;
      quickAddBtn.setAttribute('aria-label', `Add item on ${isoDate}`);
      quickAddBtn.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
      quickAddBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        handlers.onQuickAdd(isoDate, '');
      });

      header.appendChild(dayNumBtn);
      header.appendChild(quickAddBtn);
      cell.appendChild(header);

      const items = global.StickyDesk.CalendarService.getItemsForDate(isoDate);
      const itemsWrap = document.createElement('div');
      itemsWrap.className = 'month-day-items';

      const maxVisible = 3;
      for (const item of items.slice(0, maxVisible)) {
        itemsWrap.appendChild(createCalItemChip(item, handlers, false));
      }

      if (items.length > maxVisible) {
        const moreBtn = document.createElement('button');
        moreBtn.type = 'button';
        moreBtn.className = 'month-more-btn';
        moreBtn.textContent = `+${items.length - maxVisible} more`;
        moreBtn.addEventListener('click', () => handlers.onOpenDayView(cellDate));
        itemsWrap.appendChild(moreBtn);
      }

      cell.appendChild(itemsWrap);
      grid.appendChild(cell);
    }

    shell.appendChild(grid);
    container.appendChild(shell);
  }

  function renderWeeklyView(container, anchorDate, todayIso, handlers) {
    const monday = getMondayOfWeek(anchorDate);
    const weekDays = Array.from({ length: 7 }, (_, i) => addDays(monday, i));

    const shell = document.createElement('div');
    shell.className = 'week-shell';

    // Day Header Row
    const headerRow = document.createElement('div');
    headerRow.className = 'week-header-row';
    headerRow.innerHTML = '<div class="week-gutter-head">Time</div>';

    const itemsByDay = weekDays.map((d) => {
      const iso = global.StickyDesk.CalendarService.toIsoDateString(d);
      return {
        date: d,
        iso,
        items: global.StickyDesk.CalendarService.getItemsForDate(iso)
      };
    });

    for (const dayEntry of itemsByDay) {
      const head = document.createElement('div');
      head.className = `week-day-head${dayEntry.iso === todayIso ? ' is-today' : ''}`;
      head.title = 'Open Daily View';
      head.innerHTML = `
        <span class="week-day-name">${dayEntry.date.toLocaleDateString('en-US', { weekday: 'short' })}</span>
        <span class="week-day-number">${dayEntry.date.getDate()}</span>
      `;
      head.addEventListener('click', () => handlers.onOpenDayView(dayEntry.date));
      headerRow.appendChild(head);
    }
    shell.appendChild(headerRow);

    // All-Day & Unscheduled Deadline Row
    const alldayRow = document.createElement('div');
    alldayRow.className = 'week-allday-row';
    alldayRow.innerHTML = '<div class="week-allday-label">All day</div>';

    for (const dayEntry of itemsByDay) {
      const cell = document.createElement('div');
      cell.className = 'week-allday-cell';
      const alldayItems = dayEntry.items.filter((it) => it.allDay);
      for (const item of alldayItems) {
        cell.appendChild(createCalItemChip(item, handlers, true));
      }
      cell.addEventListener('click', (e) => {
        if (e.target === cell) handlers.onQuickAdd(dayEntry.iso, '');
      });
      alldayRow.appendChild(cell);
    }
    shell.appendChild(alldayRow);

    // Hourly Timeline
    const scroll = document.createElement('div');
    scroll.className = 'calendar-scroll';

    for (let hour = START_HOUR; hour <= END_HOUR; hour++) {
      const row = document.createElement('div');
      row.className = 'week-hour-row';

      const hourLabel = document.createElement('div');
      hourLabel.className = 'week-hour-label';
      hourLabel.textContent = formatHourLabel(hour);
      row.appendChild(hourLabel);

      for (const dayEntry of itemsByDay) {
        const cell = document.createElement('div');
        cell.className = 'week-hour-cell';
        const hourItems = dayEntry.items.filter((it) => {
          if (it.allDay || !it.time) return false;
          const h = parseInt(it.time.split(':')[0], 10);
          return h === hour;
        });

        for (const item of hourItems) {
          cell.appendChild(createCalItemChip(item, handlers, false));
        }

        cell.addEventListener('click', (e) => {
          if (e.target === cell) handlers.onQuickAdd(dayEntry.iso, formatHourLabel(hour));
        });

        row.appendChild(cell);
      }
      scroll.appendChild(row);
    }

    shell.appendChild(scroll);
    container.appendChild(shell);
  }

  function renderDailyView(container, anchorDate, handlers) {
    const iso = global.StickyDesk.CalendarService.toIsoDateString(anchorDate);
    const items = global.StickyDesk.CalendarService.getItemsForDate(iso);

    const layout = document.createElement('div');
    layout.className = 'day-layout';

    // Left: Timeline
    const timeline = document.createElement('div');
    timeline.className = 'day-timeline-card';

    const alldayBand = document.createElement('div');
    alldayBand.className = 'day-allday-band';
    alldayBand.innerHTML = '<div class="week-allday-label">All day</div>';

    const alldayList = document.createElement('div');
    alldayList.className = 'day-allday-list';
    const alldayItems = items.filter((it) => it.allDay);
    if (alldayItems.length === 0) {
      const hint = document.createElement('span');
      hint.style.cssText = 'font-size:12px;color:var(--text-muted);';
      hint.textContent = 'No all-day items';
      alldayList.appendChild(hint);
    } else {
      for (const item of alldayItems) {
        alldayList.appendChild(createCalItemChip(item, handlers, false));
      }
    }
    alldayBand.appendChild(alldayList);
    timeline.appendChild(alldayBand);

    const scroll = document.createElement('div');
    scroll.className = 'calendar-scroll';

    for (let hour = START_HOUR; hour <= END_HOUR; hour++) {
      const row = document.createElement('div');
      row.className = 'day-hour-row';

      const hourLabel = document.createElement('div');
      hourLabel.className = 'week-hour-label';
      hourLabel.textContent = formatHourLabel(hour);
      row.appendChild(hourLabel);

      const slot = document.createElement('div');
      slot.className = 'day-hour-slot';

      const hourItems = items.filter((it) => {
        if (it.allDay || !it.time) return false;
        const h = parseInt(it.time.split(':')[0], 10);
        return h === hour;
      });

      for (const item of hourItems) {
        slot.appendChild(createCalItemChip(item, handlers, false));
      }

      slot.addEventListener('click', (e) => {
        if (e.target === slot) handlers.onQuickAdd(iso, formatHourLabel(hour));
      });

      row.appendChild(slot);
      scroll.appendChild(row);
    }

    timeline.appendChild(scroll);
    layout.appendChild(timeline);

    // Right: Tasks vs Events Panel
    const sidePanel = document.createElement('aside');
    sidePanel.className = 'day-side-panel';

    // Tasks due on this day
    const tasks = items.filter((it) => it.kind === 'task');
    const taskBox = document.createElement('div');
    taskBox.className = 'day-panel-box';
    taskBox.innerHTML = `
      <div class="day-panel-header">
        <h3 class="day-panel-title">Tasks Due (${tasks.length})</h3>
        <button type="button" class="btn btn-ghost" data-role="add-day-task" style="padding:4px 8px;font-size:12px;">+ Task</button>
      </div>
    `;
    taskBox.querySelector('[data-role="add-day-task"]').addEventListener('click', () => {
      handlers.onQuickAdd(iso, '', 'task');
    });

    const taskList = document.createElement('div');
    taskList.className = 'day-panel-list';
    if (tasks.length === 0) {
      const p = document.createElement('p');
      p.className = 'day-panel-empty';
      p.textContent = 'No sticky note tasks due on this day.';
      taskList.appendChild(p);
    } else {
      for (const t of tasks) {
        taskList.appendChild(createCalItemChip(t, handlers, false));
      }
    }
    taskBox.appendChild(taskList);
    sidePanel.appendChild(taskBox);

    // Standalone events on this day
    const events = items.filter((it) => it.kind === 'event');
    const eventBox = document.createElement('div');
    eventBox.className = 'day-panel-box';
    eventBox.innerHTML = `
      <div class="day-panel-header">
        <h3 class="day-panel-title">Standalone Events (${events.length})</h3>
        <button type="button" class="btn btn-ghost" data-role="add-day-event" style="padding:4px 8px;font-size:12px;">+ Event</button>
      </div>
    `;
    eventBox.querySelector('[data-role="add-day-event"]').addEventListener('click', () => {
      handlers.onQuickAdd(iso, '09:00', 'event');
    });

    const eventList = document.createElement('div');
    eventList.className = 'day-panel-list';
    if (events.length === 0) {
      const p = document.createElement('p');
      p.className = 'day-panel-empty';
      p.textContent = 'No standalone calendar events scheduled.';
      eventList.appendChild(p);
    } else {
      for (const evItem of events) {
        const ev = evItem.event;
        const card = document.createElement('div');
        card.className = 'day-event-card';
        card.style.setProperty('--event-color', ev.color || '#4D6A88');

        const title = document.createElement('div');
        title.className = 'day-event-card-title';
        title.textContent = ev.title;

        const meta = document.createElement('div');
        meta.className = 'day-event-card-meta';
        const timeStr = ev.allDay ? 'All day' : `${ev.startTime}${ev.endTime ? ' – ' + ev.endTime : ''}`;
        meta.textContent = ev.location ? `${timeStr} · ${ev.location}` : timeStr;

        card.appendChild(title);
        card.appendChild(meta);
        card.addEventListener('click', () => handlers.onEditEvent(ev));
        eventList.appendChild(card);
      }
    }
    eventBox.appendChild(eventList);
    sidePanel.appendChild(eventBox);

    layout.appendChild(sidePanel);
    container.appendChild(layout);
  }

  function formatRangeTitle(mode, anchorDate) {
    if (mode === 'month') {
      return anchorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    if (mode === 'week') {
      const start = getMondayOfWeek(anchorDate);
      const end = addDays(start, 6);
      const startLabel = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const endLabel = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      return `${startLabel} – ${endLabel}`;
    }
    return anchorDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function renderCalendarView(container, state, handlers) {
    container.innerHTML = '';

    const anchorDate = state.calendarDate || new Date();
    const todayIso = global.StickyDesk.CalendarService.toIsoDateString(new Date());

    // Toolbar
    const toolbar = document.createElement('div');
    toolbar.className = 'calendar-toolbar';

    const navGroup = document.createElement('div');
    navGroup.className = 'calendar-nav-group';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'icon-nav-btn';
    prevBtn.setAttribute('aria-label', 'Previous period');
    prevBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m15 18-6-6 6-6"/></svg>';
    prevBtn.addEventListener('click', () => handlers.onStepDate(-1));

    const todayBtn = document.createElement('button');
    todayBtn.type = 'button';
    todayBtn.className = 'btn btn-secondary';
    todayBtn.style.padding = '6px 12px';
    todayBtn.style.fontSize = '12.5px';
    todayBtn.textContent = 'Today';
    todayBtn.addEventListener('click', () => handlers.onToday());

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'icon-nav-btn';
    nextBtn.setAttribute('aria-label', 'Next period');
    nextBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m9 18 6-6-6-6"/></svg>';
    nextBtn.addEventListener('click', () => handlers.onStepDate(1));

    const rangeTitle = document.createElement('h2');
    rangeTitle.className = 'calendar-range-title';
    rangeTitle.textContent = formatRangeTitle(state.calendarMode, anchorDate);

    navGroup.appendChild(prevBtn);
    navGroup.appendChild(todayBtn);
    navGroup.appendChild(nextBtn);
    navGroup.appendChild(rangeTitle);
    toolbar.appendChild(navGroup);

    const toolbarRight = document.createElement('div');
    toolbarRight.className = 'calendar-toolbar-right';

    // Task vs Event Visual Legend
    const legend = document.createElement('div');
    legend.className = 'calendar-legend';
    legend.innerHTML = `
      <span class="legend-item"><span class="legend-task-sample"></span>Task (Note)</span>
      <span class="legend-item"><span class="legend-event-sample"></span>Event</span>
    `;
    toolbarRight.appendChild(legend);

    // Monthly / Weekly / Daily Switcher
    const modeSwitch = document.createElement('div');
    modeSwitch.className = 'segmented-control';
    modeSwitch.setAttribute('role', 'tablist');
    modeSwitch.setAttribute('aria-label', 'Calendar view mode');

    for (const mode of [
      { id: 'month', label: 'Monthly' },
      { id: 'week', label: 'Weekly' },
      { id: 'day', label: 'Daily' }
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `segmented-btn${state.calendarMode === mode.id ? ' is-active' : ''}`;
      btn.textContent = mode.label;
      btn.addEventListener('click', () => handlers.onChangeMode(mode.id));
      modeSwitch.appendChild(btn);
    }
    toolbarRight.appendChild(modeSwitch);

    toolbar.appendChild(toolbarRight);
    container.appendChild(toolbar);

    if (state.calendarMode === 'month') {
      renderMonthlyView(container, anchorDate, todayIso, handlers);
    } else if (state.calendarMode === 'week') {
      renderWeeklyView(container, anchorDate, todayIso, handlers);
    } else {
      renderDailyView(container, anchorDate, handlers);
    }
  }

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.CalendarView = { renderCalendarView };
})(window);
