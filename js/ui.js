/**
 * Shared UI helpers: safe HTML escaping, smooth rounded storybook icons, toast, and modals.
 */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Smooth rounded storybook cat emblem (non-pixel).
 */
export function renderBrandCatIcon() {
  return `
    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
      <path d="M6 14 L5 5 Q5.5 3.5 7.5 4.8 L13 9 Q16 8.2 19 9 L24.5 4.8 Q26.5 3.5 27 5 L26 14 Q28 24 16 26 Q4 24 6 14 Z"
        fill="#fff8ef" stroke="#4b382e" stroke-width="2" stroke-linejoin="round"/>
      <path d="M8 11 L7.4 7.2 L11.4 9.9 Z" fill="#f3b6c6"/>
      <path d="M24 11 L24.6 7.2 L20.6 9.9 Z" fill="#f3b6c6"/>
      <circle cx="11.5" cy="17" r="2" fill="#4b382e"/>
      <circle cx="20.5" cy="17" r="2" fill="#4b382e"/>
      <circle cx="10.9" cy="16.3" r="0.65" fill="#fff"/>
      <circle cx="19.9" cy="16.3" r="0.65" fill="#fff"/>
      <ellipse cx="8.5" cy="19.6" rx="2.1" ry="1.2" fill="#f5b8c8" opacity="0.8"/>
      <ellipse cx="23.5" cy="19.6" rx="2.1" ry="1.2" fill="#f5b8c8" opacity="0.8"/>
      <ellipse cx="16" cy="18.6" rx="1.6" ry="1.1" fill="#de7f96"/>
      <path d="M13.5 20.6 Q16 22.3 18.5 20.6" fill="none" stroke="#4b382e" stroke-width="1.5" stroke-linecap="round"/>
    </svg>
  `;
}

/**
 * Smooth rounded paw icon (non-pixel).
 */
export function renderMiniPawIcon(colour = 'currentColor') {
  return `
    <svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true">
      <circle cx="5.2" cy="7.4" r="2.0" fill="${colour}"/>
      <circle cx="10" cy="5.4" r="2.1" fill="${colour}"/>
      <circle cx="14.8" cy="7.4" r="2.0" fill="${colour}"/>
      <path d="M10 9.6 C6.5 9.6 4.4 12.1 4.8 14.6 C5.1 16.5 6.8 17.2 8.4 16.6 C9.3 16.2 10.7 16.2 11.6 16.6 C13.2 17.2 14.9 16.5 15.2 14.6 C15.6 12.1 13.5 9.6 10 9.6 Z" fill="${colour}"/>
    </svg>
  `;
}

let toastTimer = null;
export function showToast(message, durationMs = 2600) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, durationMs);
}

let saveStatusTimer = null;
/**
 * Subtle persistent-feeling "Saved ✓" badge, or loud warning banner if localStorage fails.
 */
export function showSaveStatus(ok, customMessage) {
  const el = document.getElementById('save-status');
  if (!el) {
    if (!ok) showToast(customMessage || 'Warning: could not save changes to browser storage!', 6000);
    return;
  }
  if (saveStatusTimer) {
    clearTimeout(saveStatusTimer);
    saveStatusTimer = null;
  }
  if (ok) {
    el.textContent = customMessage || 'Saved ✓';
    el.classList.remove('is-error');
    el.classList.add('is-visible');
    el.setAttribute('role', 'status');
    saveStatusTimer = setTimeout(() => {
      el.classList.remove('is-visible');
    }, 1800);
  } else {
    el.textContent =
      customMessage || '⚠ Could not save! Storage may be full or blocked.';
    el.classList.add('is-error', 'is-visible');
    el.setAttribute('role', 'alert');
  }
}

const focusReturnMap = new Map();

export function openModal(modalId) {
  const el = document.getElementById(modalId);
  if (!el) return;
  focusReturnMap.set(modalId, document.activeElement);
  el.hidden = false;
  const firstFocusable = el.querySelector('input:not([type="hidden"]), select, textarea, button:not([data-close-modal])');
  if (firstFocusable) {
    setTimeout(() => firstFocusable.focus(), 0);
  }
}

export function closeModal(modalId) {
  const el = document.getElementById(modalId);
  if (!el || el.hidden) return;
  el.hidden = true;
  const prev = focusReturnMap.get(modalId);
  focusReturnMap.delete(modalId);
  if (prev && typeof prev.focus === 'function') {
    prev.focus();
  }
}

export function openDialog({ title, bodyHtml, onMount }) {
  const titleEl = document.getElementById('dialog-modal-title');
  const bodyEl = document.getElementById('dialog-modal-body');
  if (!titleEl || !bodyEl) return;
  titleEl.textContent = title;
  bodyEl.innerHTML = bodyHtml;
  openModal('dialog-modal');
  if (typeof onMount === 'function') {
    onMount(bodyEl, () => closeModal('dialog-modal'));
  }
}

export function openConfirmDialog({ title, message, confirmLabel = 'Delete', danger = true, onConfirm }) {
  openDialog({
    title,
    bodyHtml: `
      <p class="muted" style="margin:0">${escapeHtml(message)}</p>
      <div class="modal-actions">
        <button type="button" class="btn" data-close-modal="dialog-modal">Cancel</button>
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="confirm-dialog-ok">${escapeHtml(confirmLabel)}</button>
      </div>
    `,
    onMount(bodyEl, close) {
      bodyEl.querySelector('#confirm-dialog-ok').addEventListener('click', () => {
        close();
        onConfirm();
      });
    },
  });
}
