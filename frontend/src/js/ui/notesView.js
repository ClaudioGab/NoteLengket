/**
 * Notes Page View
 *
 * Renders the unified sticky note grid with status filters (All, Undone, Completed),
 * sticky note color filter (presets + custom colors), and sorting controls.
 */
(function (global) {
  'use strict';

  const SORT_OPTIONS = [
    { value: 'default', label: 'Default (Undone first)' },
    { value: 'newest', label: 'Newest' },
    { value: 'oldest', label: 'Oldest' },
    { value: 'updated', label: 'Recently Updated' },
    { value: 'alpha', label: 'Alphabetical' }
  ];

  function renderNotesView(container, state, handlers) {
    container.innerHTML = '';

    // Toolbar
    const toolbar = document.createElement('div');
    toolbar.className = 'notes-toolbar';

    const filtersGroup = document.createElement('div');
    filtersGroup.className = 'toolbar-filters';

    // Status segmented filter
    const segmented = document.createElement('div');
    segmented.className = 'segmented-control';
    segmented.setAttribute('role', 'tablist');
    segmented.setAttribute('aria-label', 'Filter notes by status');

    const statusOptions = [
      { id: 'all', label: 'All' },
      { id: 'undone', label: 'Undone' },
      { id: 'completed', label: 'Completed' }
    ];

    for (const opt of statusOptions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `segmented-btn${state.statusFilter === opt.id ? ' is-active' : ''}`;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => handlers.onChangeStatusFilter(opt.id));
      segmented.appendChild(btn);
    }
    filtersGroup.appendChild(segmented);

    // Sticky Note Color filter
    const colorGroup = document.createElement('div');
    colorGroup.className = 'color-filter-group';
    colorGroup.setAttribute('aria-label', 'Filter by sticky note color');

    const allColorBtn = document.createElement('button');
    allColorBtn.type = 'button';
    allColorBtn.className = `color-filter-all${state.colorFilter === 'all' ? ' is-active' : ''}`;
    allColorBtn.textContent = 'All Colors';
    allColorBtn.addEventListener('click', () => handlers.onChangeColorFilter('all'));
    colorGroup.appendChild(allColorBtn);

    const presetColors = global.StickyDesk.MockData.STICKY_COLORS;
    const customColors = global.StickyDesk.NoteService.getUsedColors().map((hex) => ({
      id: hex,
      name: `Custom ${hex}`,
      hex
    }));

    for (const color of [...presetColors, ...customColors]) {
      const dot = document.createElement('button');
      dot.type = 'button';
      const isSelected = state.colorFilter.toUpperCase() === color.hex.toUpperCase();
      dot.className = `color-filter-dot${isSelected ? ' is-active' : ''}`;
      dot.style.backgroundColor = color.hex;
      dot.title = color.name;
      dot.setAttribute('aria-label', `Filter color ${color.name}`);
      dot.addEventListener('click', () => {
        handlers.onChangeColorFilter(isSelected ? 'all' : color.hex);
      });
      colorGroup.appendChild(dot);
    }

    filtersGroup.appendChild(colorGroup);
    toolbar.appendChild(filtersGroup);

    // Sort Select
    const toolbarRight = document.createElement('div');
    toolbarRight.className = 'toolbar-right';

    const sortWrapper = document.createElement('label');
    sortWrapper.className = 'sort-control';
    sortWrapper.textContent = 'Sort';

    const select = document.createElement('select');
    select.id = 'notes-sort-select';
    select.className = 'sort-select';
    select.setAttribute('aria-label', 'Sort sticky notes');

    for (const opt of SORT_OPTIONS) {
      const optionEl = document.createElement('option');
      optionEl.value = opt.value;
      optionEl.textContent = opt.label;
      if (state.sortBy === opt.value) optionEl.selected = true;
      select.appendChild(optionEl);
    }

    select.addEventListener('change', (e) => handlers.onChangeSort(e.target.value));
    sortWrapper.appendChild(select);
    toolbarRight.appendChild(sortWrapper);
    toolbar.appendChild(toolbarRight);

    container.appendChild(toolbar);

    // Query Notes
    const notes = global.StickyDesk.NoteService.queryNotes({
      status: state.statusFilter,
      color: state.colorFilter,
      sortBy: state.sortBy
    });

    if (notes.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `
        <div class="empty-state-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <rect x="4" y="4" width="16" height="16" rx="3"></rect>
            <path d="M8 9h8M8 13h6"></path>
          </svg>
        </div>
        <h3>No matching sticky notes</h3>
        <p>${state.colorFilter !== 'all' || state.statusFilter !== 'all'
          ? 'Try clearing your active filters or create a fresh note.'
          : 'Capture quick thoughts, checklists, or tasks with deadlines.'}</p>
      `;
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'btn btn-primary';
      actionBtn.textContent = state.colorFilter !== 'all' ? 'Reset Color Filter' : '+ Create Sticky Note';
      actionBtn.addEventListener('click', () => {
        if (state.colorFilter !== 'all') {
          handlers.onChangeColorFilter('all');
        } else {
          handlers.onCreateNote();
        }
      });
      empty.appendChild(actionBtn);
      container.appendChild(empty);
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'notes-grid';

    for (const note of notes) {
      const card = global.StickyDesk.NoteCard.createNoteCard(note, {
        isDeletedMode: false,
        onToggleComplete: handlers.onToggleComplete,
        onToggleTodoItem: handlers.onToggleTodoItem,
        onEdit: handlers.onEditNote,
        onDelete: handlers.onDeleteNote,
        onOpenFloating: handlers.onOpenFloating
      });
      grid.appendChild(card);
    }

    container.appendChild(grid);
  }

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.NotesView = { renderNotesView };
})(window);
