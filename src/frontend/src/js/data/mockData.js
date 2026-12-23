/**
 * Pilihan warna sticky note dan event. Data demo sudah dihapus karena data
 * sekarang berasal dari backend.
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

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.MockData = {
    STICKY_COLORS,
    EVENT_COLORS
  };
})(window);
