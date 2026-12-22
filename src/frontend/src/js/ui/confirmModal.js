/**
 * Custom Confirmation Modal & Non-Intrusive Toast Notifications
 */
(function (global) {
  'use strict';

  function showToast(message, options = {}) {
    const region = document.getElementById('toast-region');
    if (!region) return;

    const toast = document.createElement('div');
    toast.className = 'toast';

    const msgSpan = document.createElement('span');
    msgSpan.textContent = message;
    toast.appendChild(msgSpan);

    if (options.actionLabel && typeof options.onAction === 'function') {
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'toast-action';
      actionBtn.textContent = options.actionLabel;
      actionBtn.addEventListener('click', () => {
        options.onAction();
        toast.remove();
      });
      toast.appendChild(actionBtn);
    }

    region.appendChild(toast);

    const duration = options.duration || 3800;
    setTimeout(() => {
      if (toast.isConnected) {
        toast.remove();
      }
    }, duration);
  }

  function showConfirmModal({
    title = 'Confirm action',
    message = 'Are you sure?',
    confirmLabel = 'Confirm',
    danger = false,
    onConfirm
  }) {
    const root = document.getElementById('modal-root');
    if (!root) return;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    backdrop.innerHTML = `
      <div class="modal-dialog is-compact">
        <div class="modal-header">
          <h2 class="modal-title"></h2>
          <button type="button" class="modal-close-btn" aria-label="Close dialog">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <p class="confirm-message"></p>
        </div>
        <div class="modal-footer">
          <div class="modal-footer-right">
            <button type="button" class="btn btn-secondary" data-role="cancel">Cancel</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-role="confirm"></button>
          </div>
        </div>
      </div>
    `;

    backdrop.querySelector('.modal-title').textContent = title;
    backdrop.querySelector('.confirm-message').textContent = message;
    backdrop.querySelector('[data-role="confirm"]').textContent = confirmLabel;

    function close() {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
    }

    function onKey(e) {
      if (e.key === 'Escape') close();
    }

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    backdrop.querySelector('.modal-close-btn').addEventListener('click', close);
    backdrop.querySelector('[data-role="cancel"]').addEventListener('click', close);
    backdrop.querySelector('[data-role="confirm"]').addEventListener('click', () => {
      close();
      if (typeof onConfirm === 'function') onConfirm();
    });

    document.addEventListener('keydown', onKey);
    root.appendChild(backdrop);
    backdrop.querySelector('[data-role="confirm"]').focus();
  }

  global.StickyDesk = global.StickyDesk || {};
  global.StickyDesk.Feedback = { showToast, showConfirmModal };
})(window);
