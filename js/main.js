/**
 * Purrfect City app bootstrap (3D City + 2D City + Manage).
 * Preserves all existing Stage 1–2 data, CRUD, quick log, and JSON backup features.
 */

import {
  addSemester,
  getActiveSemester,
  getPendingTaskCount,
  getState,
  initStore,
  loadSampleSemester,
  setActiveSemester,
  subscribe,
} from './store.js';
import {
  closeModal,
  escapeHtml,
  openDialog,
  renderBrandCatIcon,
  renderMiniPawIcon,
  showToast,
} from './ui.js';
import { renderCity3DView, unmountCity3DView } from './city3d/city3dView.js';
import { renderCityView } from './views/cityView.js';
import { openQuickLogModal } from './views/logModal.js';
import { renderManageView } from './views/manageView.js';
import { openPostOfficeModal, openTodayModal } from './views/postOfficeModal.js';

const mainEl = document.getElementById('app-main');
const semesterSelect = document.getElementById('semester-select');
const openLogBtn = document.getElementById('open-log-btn');
const openTodayBtn = document.getElementById('open-today-btn');
const openPoBtn = document.getElementById('open-po-btn');
const poHeaderBadge = document.getElementById('po-header-badge');
const tabButtons = document.querySelectorAll('[data-tab]');

document.getElementById('brand-icon').innerHTML = renderBrandCatIcon();
document.getElementById('log-btn-paw').innerHTML = renderMiniPawIcon('#3f2130');

let currentWarning = null;
let activeTab = 'city3d';
let lastEvent = null;

function setActiveTab(tabName) {
  if (tabName !== 'city3d' && tabName !== 'city' && tabName !== 'manage') return;
  if (activeTab === 'city3d' && tabName !== 'city3d') {
    unmountCity3DView();
  }
  activeTab = tabName;
  tabButtons.forEach((btn) => {
    const isActive = btn.dataset.tab === activeTab;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });
  mainEl.classList.toggle('is-3d-mode', activeTab === 'city3d');
  render(null);
}

function openCreateSemesterModal() {
  openDialog({
    title: 'New Semester',
    bodyHtml: `
      <form id="quick-sem-form" class="form-stack">
        <div id="quick-sem-error" class="notice-error" hidden></div>
        <div class="field">
          <label for="quick-sem-name">Semester name</label>
          <input id="quick-sem-name" class="input" type="text" placeholder="e.g. 3rd Semester Finals" maxlength="60" required />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn" data-close-modal="dialog-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">Create</button>
        </div>
      </form>
    `,
    onMount(bodyEl, close) {
      const form = bodyEl.querySelector('#quick-sem-form');
      const errBox = bodyEl.querySelector('#quick-sem-error');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
          addSemester(bodyEl.querySelector('#quick-sem-name').value);
          close();
          showToast('New neighbourhood created!');
        } catch (err) {
          errBox.textContent = err.message;
          errBox.hidden = false;
        }
      });
    },
  });
}

function syncHeader() {
  const active = getActiveSemester();
  const state = getState();

  if (state.semesters.length === 0) {
    semesterSelect.innerHTML = '<option value="">No semesters yet</option>';
    semesterSelect.disabled = true;
    openLogBtn.disabled = true;
    openTodayBtn.disabled = true;
    openPoBtn.disabled = true;
    poHeaderBadge.textContent = '0';
    poHeaderBadge.classList.add('is-zero');
    return;
  }

  semesterSelect.disabled = false;
  openTodayBtn.disabled = false;
  openPoBtn.disabled = false;
  const pendingCount = getPendingTaskCount(active?.id);
  poHeaderBadge.textContent = String(pendingCount);
  poHeaderBadge.classList.toggle('is-zero', pendingCount === 0);
  semesterSelect.innerHTML = state.semesters
    .map(
      (s) =>
        `<option value="${escapeHtml(s.id)}" ${s.id === active?.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`
    )
    .join('');

  const hasSubjects = state.subjects.some((sub) => sub.semesterId === active?.id);
  openLogBtn.disabled = !hasSubjects;
}

function render(event) {
  if (event) lastEvent = event;
  syncHeader();
  mainEl.classList.toggle('is-3d-mode', activeTab === 'city3d');

  if (activeTab === 'city3d') {
    renderCity3DView(mainEl, {
      onSwitchTab: setActiveTab,
      preserveCamera: Boolean(event && event.type !== 'semester:switch' && event.type !== 'data:import'),
    });
  } else if (activeTab === 'city') {
    renderCityView(mainEl, {
      lastEvent,
      onSwitchTab: setActiveTab,
      onLoadSample: () => {
        loadSampleSemester();
        showToast('Sample 3rd semester loaded!');
      },
      onCreateSemester: openCreateSemesterModal,
    });
  } else {
    renderManageView(mainEl, currentWarning);
    currentWarning = null;
  }
}

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
});

semesterSelect.addEventListener('change', () => {
  setActiveSemester(semesterSelect.value);
});

openLogBtn.addEventListener('click', () => openQuickLogModal());
openTodayBtn.addEventListener('click', () => openTodayModal());
openPoBtn.addEventListener('click', () => openPostOfficeModal());

// Global modal close handlers (X button, Cancel button, backdrop click)
document.addEventListener('click', (e) => {
  const closeTrigger = e.target.closest('[data-close-modal]');
  if (closeTrigger) {
    closeModal(closeTrigger.dataset.closeModal);
    return;
  }
  if (e.target.classList.contains('modal-backdrop') && !e.target.hidden) {
    closeModal(e.target.id);
  }
});

// Keyboard shortcuts: Esc closes top modal, L opens Quick Log
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const dialog = document.getElementById('dialog-modal');
    const logModal = document.getElementById('log-modal');
    const poModal = document.getElementById('post-office-modal');
    const nbModal = document.getElementById('notebook-modal');
    const stModal = document.getElementById('subtopics-modal');
    if (dialog && !dialog.hidden) {
      closeModal('dialog-modal');
    } else if (logModal && !logModal.hidden) {
      closeModal('log-modal');
    } else if (stModal && !stModal.hidden) {
      closeModal('subtopics-modal');
    } else if (poModal && !poModal.hidden) {
      closeModal('post-office-modal');
    } else if (nbModal && !nbModal.hidden) {
      closeModal('notebook-modal');
    }
    return;
  }

  const tag = document.activeElement?.tagName;
  const isTyping =
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    document.activeElement?.isContentEditable;
  const anyModalOpen =
    !document.getElementById('dialog-modal').hidden ||
    !document.getElementById('log-modal').hidden ||
    !document.getElementById('post-office-modal').hidden ||
    !document.getElementById('notebook-modal').hidden ||
    !document.getElementById('subtopics-modal').hidden;

  if (
    !isTyping &&
    !anyModalOpen &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    e.key.toLowerCase() === 'l'
  ) {
    e.preventDefault();
    if (!openLogBtn.disabled) openQuickLogModal();
  }
});

const { loadWarning } = initStore();
currentWarning = loadWarning;
if (currentWarning) {
  setActiveTab('manage');
} else {
  render(null);
}

subscribe((_nextState, event) => {
  if (
    activeTab === 'city3d' &&
    event &&
    (event.type === 'book:add' || event.type === 'book:update' || event.type === 'book:delete')
  ) {
    return;
  }
  render(event);
});
