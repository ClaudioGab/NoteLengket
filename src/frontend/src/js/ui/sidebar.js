/**
 * Sidebar Navigation Controller
 *
 * Manages:
 * - Expandable/collapsible Notes navigation group (To Do, Completed, Deleted)
 * - Calendar navigation item
 * - Active selection indicators and live note counters
 * - Mobile drawer open/close
 */
(function (global) {
  'use strict';

  function initSidebar(handlers) {
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const notesGroup = document.getElementById('nav-notes-group');
    const notesToggle = document.getElementById('nav-notes-toggle');
    const newNoteBtn = document.getElementById('btn-new-note');

    const navButtons = {
      notesAll: document.getElementById('nav-notes-btn'),
      notesTodo: document.getElementById('nav-todo-btn'),
      notesCompleted: document.getElementById('nav-completed-btn'),
      deleted: document.getElementById('nav-deleted-btn'),
      calendar: document.getElementById('nav-calendar-btn')
    };

    function closeMobileDrawer() {
      sidebar.classList.remove('is-open');
      backdrop.classList.remove('is-open');
    }

    function openMobileDrawer() {
      sidebar.classList.add('is-open');
      backdrop.classList.add('is-open');
    }

    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener('click', openMobileDrawer);
    }
    if (backdrop) {
      backdrop.addEventListener('click', closeMobileDrawer);
    }

    // Expand / Collapse Notes Submenu
    if (notesToggle && notesGroup) {
      notesToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const isCollapsed = notesGroup.classList.toggle('is-collapsed');
        notesToggle.setAttribute('aria-expanded', String(!isCollapsed));
      });
    }

    if (newNoteBtn) {
      newNoteBtn.addEventListener('click', () => {
        closeMobileDrawer();
        handlers.onNewNote();
      });
    }

    navButtons.notesAll.addEventListener('click', () => {
      closeMobileDrawer();
      handlers.onNavigate('notes', 'all');
    });

    navButtons.notesTodo.addEventListener('click', () => {
      closeMobileDrawer();
      handlers.onNavigate('notes', 'undone');
    });

    navButtons.notesCompleted.addEventListener('click', () => {
      closeMobileDrawer();
      handlers.onNavigate('notes', 'completed');
    });

    navButtons.deleted.addEventListener('click', () => {
      closeMobileDrawer();
      handlers.onNavigate('deleted');
    });

    navButtons.calendar.addEventListener('click', () => {
      closeMobileDrawer();
      handlers.onNavigate('calendar');
    });
  }

  function updateSidebar(state, counts) {
    const notesRow = document.getElementById('nav-notes-row');
    const calendarRow = document.getElementById('nav-calendar-row');
    const todoBtn = document.getElementById('nav-todo-btn');
    const completedBtn = document.getElementById('nav-completed-btn');
    const deletedBtn = document.getElementById('nav-deleted-btn');

    notesRow.classList.remove('is-active');
    calendarRow.classList.remove('is-active');
    todoBtn.classList.remove('is-active');
    completedBtn.classList.remove('is-active');
    deletedBtn.classList.remove('is-active');

    if (state.view === 'notes') {
      if (state.statusFilter === 'undone') {
        todoBtn.classList.add('is-active');
      } else if (state.statusFilter === 'completed') {
        completedBtn.classList.add('is-active');
      } else {
        notesRow.classList.add('is-active');
      }
    } else if (state.view === 'deleted') {
      deletedBtn.classList.add('is-active');
    } else if (state.view === 'calendar') {
      calendarRow.classList.add('is-active');
    }

    document.getElementById('count-notes-all').textContent = counts.activeTotal;
    document.getElementById('count-notes-todo').textContent = counts.todoCount;
    document.getElementById('count-notes-completed').textContent = counts.completedCount;
    document.getElementById('count-notes-deleted').textContent = counts.deletedCount;
  }

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.Sidebar = { initSidebar, updateSidebar };
})(window);
