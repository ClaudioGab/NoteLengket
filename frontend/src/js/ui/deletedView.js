/**
 * Deleted Notes View
 *
 * Displays soft-deleted sticky notes and lets the user:
 * - Restore a note back to active Notes (and Calendar if it has a deadline)
 * - Permanently delete a note
 * - Empty all deleted notes
 */
(function (global) {
  'use strict';

  function renderDeletedView(container, handlers) {
    container.innerHTML = '';

    const deletedNotes = global.StickyDesk.NoteService.getDeletedNotes();

    if (deletedNotes.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `
        <div class="empty-state-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 6h18"></path>
            <path d="M8 6V4h8v2"></path>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path>
          </svg>
        </div>
        <h3>Trash is empty</h3>
        <p>Deleted sticky notes appear here first so you can restore them anytime or remove them permanently.</p>
      `;
      container.appendChild(empty);
      return;
    }

    const banner = document.createElement('div');
    banner.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px;padding:10px 14px;border-radius:10px;background:rgba(255,255,255,0.65);border:1px solid var(--border-subtle);font-size:13px;color:var(--text-secondary);';
    banner.innerHTML = `
      <span>Deleted notes are hidden from Notes and Calendar until restored.</span>
    `;
    container.appendChild(banner);

    const grid = document.createElement('div');
    grid.className = 'notes-grid';

    for (const note of deletedNotes) {
      const card = global.StickyDesk.NoteCard.createNoteCard(note, {
        isDeletedMode: true,
        onRestore: handlers.onRestore,
        onPermanentDelete: handlers.onPermanentDelete
      });
      grid.appendChild(card);
    }

    container.appendChild(grid);
  }

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.DeletedView = { renderDeletedView };
})(window);
