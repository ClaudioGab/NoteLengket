/**
 * StickyDesk Mock Data Seed
 * Dates are computed relative to the current day so Notes and Calendar
 * always display realistic upcoming tasks and events.
 */
(function (global) {
  'use strict';

  const STICKY_COLORS = [
    { id: 'yellow', name: 'Yellow', hex: '#FFF2AC' },
    { id: 'pink', name: 'Pink', hex: '#F7D9E2' },
    { id: 'blue', name: 'Blue', hex: '#D8E8FA' },
    { id: 'green', name: 'Green', hex: '#DDF0D7' }
  ];

  const EVENT_COLORS = [
    { id: 'slate', name: 'Slate', hex: '#4D6A88' },
    { id: 'terracotta', name: 'Terracotta', hex: '#C96A42' },
    { id: 'sage', name: 'Sage', hex: '#548266' },
    { id: 'plum', name: 'Plum', hex: '#7C5D86' }
  ];

  function toIsoDate(offsetDays) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offsetDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function toTimestamp(offsetHours) {
    return new Date(Date.now() + offsetHours * 3600 * 1000).toISOString();
  }

  function createInitialNotes() {
    return [
      {
        id: 'note-1',
        title: 'Sprint Review Prep',
        type: 'todo',
        content: '',
        items: [
          { id: 'item-1a', text: 'Finalize StickyDesk UI walkthrough', done: true },
          { id: 'item-1b', text: 'Document Spring Boot REST DTOs', done: false },
          { id: 'item-1c', text: 'Prepare Electron IPC demo notes', done: false }
        ],
        color: '#FFF2AC',
        deadline: toIsoDate(0),
        deadlineTime: '15:00',
        completed: false,
        alwaysOnTop: true,
        createdAt: toTimestamp(-48),
        updatedAt: toTimestamp(-2),
        deletedAt: null
      },
      {
        id: 'note-2',
        title: 'Design System Principles',
        type: 'text',
        content: 'Keep surfaces warm (#F5F3EF), reduce border noise, and reveal card actions only on hover so notes stay calm and readable.',
        items: [],
        color: '#D8E8FA',
        deadline: null,
        deadlineTime: '',
        completed: false,
        alwaysOnTop: false,
        createdAt: toTimestamp(-72),
        updatedAt: toTimestamp(-10),
        deletedAt: null
      },
      {
        id: 'note-3',
        title: 'Grocery & Desk Errands',
        type: 'todo',
        content: '',
        items: [
          { id: 'item-3a', text: 'Coffee beans (medium roast)', done: false },
          { id: 'item-3b', text: 'Dot-grid notebook refill', done: false },
          { id: 'item-3c', text: 'USB-C braided cable', done: true }
        ],
        color: '#DDF0D7',
        deadline: toIsoDate(1),
        deadlineTime: '',
        completed: false,
        alwaysOnTop: false,
        createdAt: toTimestamp(-36),
        updatedAt: toTimestamp(-6),
        deletedAt: null
      },
      {
        id: 'note-4',
        title: 'Portfolio Case Study Outline',
        type: 'text',
        content: 'Explain how Note deadlines and Calendar tasks share a single source of truth, plus why Electron floating windows use separate BrowserWindows.',
        items: [],
        color: '#F7D9E2',
        deadline: toIsoDate(3),
        deadlineTime: '10:30',
        completed: false,
        alwaysOnTop: false,
        createdAt: toTimestamp(-24),
        updatedAt: toTimestamp(-1),
        deletedAt: null
      },
      {
        id: 'note-5',
        title: 'SQLite Schema Draft',
        type: 'todo',
        content: '',
        items: [
          { id: 'item-5a', text: 'Define notes table with soft delete', done: true },
          { id: 'item-5b', text: 'Add note_checklist_items foreign key', done: true },
          { id: 'item-5c', text: 'Define calendar_events table', done: true }
        ],
        color: '#FFF2AC',
        deadline: toIsoDate(-1),
        deadlineTime: '',
        completed: true,
        alwaysOnTop: false,
        createdAt: toTimestamp(-96),
        updatedAt: toTimestamp(-18),
        deletedAt: null
      },
      {
        id: 'note-6',
        title: 'Keyboard Shortcuts Idea',
        type: 'text',
        content: 'Cmd/Ctrl + N for quick sticky note, Escape to close dialogs, and single click on calendar date to schedule a task or event.',
        items: [],
        color: '#D8E8FA',
        deadline: null,
        deadlineTime: '',
        completed: true,
        alwaysOnTop: false,
        createdAt: toTimestamp(-120),
        updatedAt: toTimestamp(-30),
        deletedAt: null
      },
      {
        id: 'note-7',
        title: 'Old Color Palette Experiment',
        type: 'text',
        content: 'Tested bright neon sticky notes earlier — archived in favor of softer pastel tones for comfortable desktop reading.',
        items: [],
        color: '#F7D9E2',
        deadline: toIsoDate(2),
        deadlineTime: '',
        completed: false,
        alwaysOnTop: false,
        createdAt: toTimestamp(-140),
        updatedAt: toTimestamp(-40),
        deletedAt: toTimestamp(-5)
      }
    ];
  }

  function createInitialEvents() {
    return [
      {
        id: 'event-1',
        title: 'Architecture Sync with Backend Lead',
        date: toIsoDate(0),
        startTime: '10:00',
        endTime: '11:00',
        allDay: false,
        location: 'Studio Meet Room',
        notes: 'Align on Spring Boot REST API contracts and SQLite migrations.',
        color: '#4D6A88',
        createdAt: toTimestamp(-40),
        updatedAt: toTimestamp(-10)
      },
      {
        id: 'event-2',
        title: 'Deep Focus UI Polish Block',
        date: toIsoDate(0),
        startTime: '13:30',
        endTime: '15:00',
        allDay: false,
        location: 'Desk',
        notes: 'Review spacing, hover controls, and calendar contrast.',
        color: '#548266',
        createdAt: toTimestamp(-32),
        updatedAt: toTimestamp(-8)
      },
      {
        id: 'event-3',
        title: 'Weekly Team Demo',
        date: toIsoDate(2),
        startTime: '16:00',
        endTime: '17:00',
        allDay: false,
        location: 'Zoom / Desk',
        notes: 'Present StickyDesk frontend prototype.',
        color: '#C96A42',
        createdAt: toTimestamp(-20),
        updatedAt: toTimestamp(-4)
      },
      {
        id: 'event-4',
        title: 'Java + SQLite Milestone Kickoff',
        date: toIsoDate(4),
        startTime: '',
        endTime: '',
        allDay: true,
        location: '',
        notes: 'Start connecting frontend repository adapter to Spring Boot endpoints.',
        color: '#7C5D86',
        createdAt: toTimestamp(-16),
        updatedAt: toTimestamp(-2)
      }
    ];
  }

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.MockData = {
    STICKY_COLORS,
    EVENT_COLORS,
    createInitialNotes,
    createInitialEvents
  };
})(window);
