/**
 * Post Office Checklist Board & "Today" Due-Soon Modal.
 * Single source of truth: shares `state.tasks` directly with Subject Notebooks
 * (pending work added inside a house notebook appears here as the exact same item!).
 */

import {
  addTask,
  deleteTask,
  getActiveSemester,
  getState,
  toggleTaskDone,
  updateTask,
} from '../store.js';
import { daysUntilLocal, formatLocalDate } from '../time.js';
import { escapeHtml, openConfirmDialog, openDialog, showToast } from '../ui.js';

let activeTab = 'test'; // 'test' | 'pending'
let completedExpanded = false;

/**
 * Cheerful burst of golden stars at click position (skipped under prefers-reduced-motion).
 */
export function spawnStarBurst(x, y) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let layer = document.getElementById('star-burst-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'star-burst-layer';
    layer.className = 'star-burst-layer';
    document.body.appendChild(layer);
  }

  const colors = ['#ffe070', '#ffbe5c', '#f5a7be', '#9fd6b0', '#c7b8f5'];
  const count = 12;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const dist = 36 + Math.random() * 54;
    const el = document.createElement('div');
    el.className = 'star-particle';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
    el.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist - 14)}px`);
    const col = colors[i % colors.length];
    el.innerHTML = `<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M10 1 L12.4 7.6 L19 10 L12.4 12.4 L10 19 L7.6 12.4 L1 10 L7.6 7.6 Z" fill="${col}" stroke="#4b382e" stroke-width="1"/></svg>`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 750);
  }
}

function sortTasksByDueDate(tasks) {
  return [...tasks].sort((a, b) => {
    const hasA = Boolean(a.dueDate);
    const hasB = Boolean(b.dueDate);
    if (hasA && hasB) {
      if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    } else if (hasA) {
      return -1;
    } else if (hasB) {
      return 1;
    }
    return (a.createdAt || '').localeCompare(b.createdAt || '');
  });
}

function formatDueMeta(dueDate, isDone) {
  if (!dueDate) return { text: 'No due date', cls: '' };
  const days = daysUntilLocal(dueDate);
  const dateLabel = formatLocalDate(dueDate);
  if (isDone) return { text: dateLabel, cls: '' };
  if (days < 0) return { text: `${Math.abs(days)}d overdue · ${dateLabel}`, cls: 'is-overdue' };
  if (days === 0) return { text: `Due today · ${dateLabel}`, cls: 'is-today' };
  if (days === 1) return { text: `Tomorrow · ${dateLabel}`, cls: '' };
  return { text: `In ${days}d · ${dateLabel}`, cls: '' };
}

function openEditTaskDialog(task, onAfter) {
  const state = getState();
  const subjects = state.subjects.filter((s) => s.semesterId === task.semesterId);

  openDialog({
    title: 'Edit Checklist Item',
    bodyHtml: `
      <form id="edit-task-form" class="form-stack">
        <div id="edit-task-error" class="notice-error" hidden></div>
        <div class="field">
          <label for="et-title">Title</label>
          <input id="et-title" class="input" type="text" value="${escapeHtml(task.title)}" maxlength="100" required />
        </div>
        <div class="field-grid-2">
          <div class="field">
            <label for="et-kind">Tab</label>
            <select id="et-kind" class="select">
              <option value="test" ${task.kind === 'test' ? 'selected' : ''}>Test</option>
              <option value="pending" ${task.kind === 'pending' ? 'selected' : ''}>Pending work</option>
            </select>
          </div>
          <div class="field">
            <label for="et-due">Due date (optional)</label>
            <input id="et-due" class="input" type="date" value="${escapeHtml(task.dueDate || '')}" />
          </div>
        </div>
        <div class="field">
          <label for="et-subject">Subject</label>
          <select id="et-subject" class="select">
            <option value="">General</option>
            ${subjects
              .map(
                (s) =>
                  `<option value="${escapeHtml(s.id)}" ${s.id === task.subjectId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="field">
          <label for="et-note">Note (optional)</label>
          <textarea id="et-note" class="textarea" maxlength="400">${escapeHtml(task.note || '')}</textarea>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn" data-close-modal="dialog-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </form>
    `,
    onMount(bodyEl, close) {
      const form = bodyEl.querySelector('#edit-task-form');
      const errBox = bodyEl.querySelector('#edit-task-error');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
          updateTask(task.id, {
            title: bodyEl.querySelector('#et-title').value,
            kind: bodyEl.querySelector('#et-kind').value,
            dueDate: bodyEl.querySelector('#et-due').value || null,
            subjectId: bodyEl.querySelector('#et-subject').value || null,
            note: bodyEl.querySelector('#et-note').value,
          });
          close();
          showToast('Item updated.');
          if (onAfter) onAfter();
        } catch (err) {
          errBox.textContent = err.message;
          errBox.hidden = false;
        }
      });
    },
  });
}

function renderTaskRow(task, subjectMap) {
  const sub = task.subjectId ? subjectMap.get(task.subjectId) : null;
  const due = formatDueMeta(task.dueDate, task.done);
  const rowCls = task.done
    ? 'is-done'
    : due.cls === 'is-overdue'
      ? 'is-overdue'
      : due.cls === 'is-today'
        ? 'is-due-today'
        : '';

  return `
    <li class="po-item ${rowCls}">
      <button
        type="button"
        class="po-check-btn ${task.done ? 'is-checked' : ''}"
        data-po-toggle="${escapeHtml(task.id)}"
        aria-label="${task.done ? `Untick ${escapeHtml(task.title)}` : `Complete ${escapeHtml(task.title)}`}"
        title="${task.done ? 'Move back to active' : 'Mark completed'}"
      >${task.done ? '✓' : ''}</button>
      <div class="po-item-body">
        <div class="po-item-title">${escapeHtml(task.title)}</div>
        <div class="po-item-meta">
          ${
            sub
              ? `<span class="row-wrap" style="gap:0.28rem"><span class="colour-dot" data-colour="${escapeHtml(sub.colour)}"></span><span>${escapeHtml(sub.name)}</span></span>`
              : `<span class="tiny-text">General</span>`
          }
          <span class="po-due-badge ${due.cls}">${escapeHtml(due.text)}</span>
        </div>
        ${task.note ? `<p class="po-item-note">${escapeHtml(task.note)}</p>` : ''}
      </div>
      <div class="po-item-actions">
        <button type="button" class="btn btn-sm btn-ghost" data-po-edit="${escapeHtml(task.id)}">Edit</button>
        <button type="button" class="btn btn-sm btn-ghost" data-po-delete="${escapeHtml(task.id)}" aria-label="Delete ${escapeHtml(task.title)}">✕</button>
      </div>
    </li>
  `;
}

export function openPostOfficeModal({ initialTab = activeTab } = {}) {
  if (initialTab === 'test' || initialTab === 'pending') activeTab = initialTab;

  const modalEl = document.getElementById('post-office-modal');
  const bodyEl = document.getElementById('post-office-body');
  if (!modalEl || !bodyEl) return;

  function renderBoard() {
    const state = getState();
    const activeSemester = getActiveSemester();
    if (!activeSemester) {
      bodyEl.innerHTML = `
        <p class="muted" style="margin:0 0 0.75rem">Create a semester first (or click <strong>Load sample semester</strong> in Manage) to open the Post Office checklist.</p>
        <div class="modal-actions"><button type="button" class="btn" data-close-modal="post-office-modal">Close</button></div>
      `;
      return;
    }

    const subjects = state.subjects.filter((s) => s.semesterId === activeSemester.id);
    const subjectMap = new Map(subjects.map((s) => [s.id, s]));
    const semTasks = state.tasks.filter((t) => t.semesterId === activeSemester.id);

    const testsPending = semTasks.filter((t) => t.kind === 'test' && !t.done).length;
    const workPending = semTasks.filter((t) => t.kind === 'pending' && !t.done).length;

    const currentItems = semTasks.filter((t) => t.kind === activeTab);
    const activeItems = sortTasksByDueDate(currentItems.filter((t) => !t.done));
    const doneItems = currentItems
      .filter((t) => t.done)
      .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));

    bodyEl.innerHTML = `
      <div class="po-tabs" role="tablist" aria-label="Post Office sections">
        <button type="button" class="po-tab ${activeTab === 'test' ? 'is-active' : ''}" role="tab" aria-selected="${activeTab === 'test'}" data-po-tab="test">
          Tests <span class="po-count-pill ${testsPending === 0 ? 'is-zero' : ''}">${testsPending}</span>
        </button>
        <button type="button" class="po-tab ${activeTab === 'pending' ? 'is-active' : ''}" role="tab" aria-selected="${activeTab === 'pending'}" data-po-tab="pending">
          Pending work <span class="po-count-pill ${workPending === 0 ? 'is-zero' : ''}">${workPending}</span>
        </button>
      </div>

      <form id="po-add-form" class="po-add-card form-stack" style="gap:0.55rem">
        <div id="po-add-error" class="notice-error" hidden></div>
        <div class="field-grid-2">
          <div class="field">
            <label for="po-new-title">${activeTab === 'test' ? 'Test name' : 'Task title'}</label>
            <input id="po-new-title" class="input" type="text" placeholder="${activeTab === 'test' ? 'e.g. DSA Midterm Quiz' : 'e.g. Lab Record 3'}" maxlength="100" required />
          </div>
          <div class="field">
            <label for="po-new-due">Due date (local)</label>
            <input id="po-new-due" class="input" type="date" />
          </div>
        </div>
        <div class="field-grid-2">
          <div class="field">
            <label for="po-new-subject">Subject</label>
            <select id="po-new-subject" class="select">
              <option value="">General</option>
              ${subjects.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="po-new-note">Note (optional)</label>
            <input id="po-new-note" class="input" type="text" placeholder="Chapters, room, or reminder..." maxlength="240" />
          </div>
        </div>
        <div class="row-between">
          <span class="tiny-text">Pending work added in a house notebook also appears right here!</span>
          <button type="submit" class="btn btn-primary btn-sm">+ Add ${activeTab === 'test' ? 'test' : 'task'}</button>
        </div>
      </form>

      ${
        activeItems.length === 0
          ? `<p class="muted" style="margin:0.4rem 0;text-align:center">Nothing pending in ${activeTab === 'test' ? 'Tests' : 'Pending work'} — Pip the postman says great job! 🐾</p>`
          : `<ul class="po-list">${activeItems.map((t) => renderTaskRow(t, subjectMap)).join('')}</ul>`
      }

      ${
        doneItems.length > 0
          ? `<div class="po-completed-section">
               <button type="button" class="po-completed-toggle" id="po-toggle-completed" aria-expanded="${completedExpanded}">
                 ${completedExpanded ? '▾' : '▸'} Completed (${doneItems.length})
               </button>
               ${
                 completedExpanded
                   ? `<ul class="po-list" style="margin-top:0.5rem">${doneItems.map((t) => renderTaskRow(t, subjectMap)).join('')}</ul>`
                   : ''
               }
             </div>`
          : ''
      }
    `;

    bodyEl.querySelectorAll('[data-po-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.poTab;
        renderBoard();
      });
    });

    bodyEl.querySelector('#po-add-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const errBox = bodyEl.querySelector('#po-add-error');
      errBox.hidden = true;
      try {
        addTask({
          semesterId: activeSemester.id,
          subjectId: bodyEl.querySelector('#po-new-subject').value || null,
          kind: activeTab,
          title: bodyEl.querySelector('#po-new-title').value,
          dueDate: bodyEl.querySelector('#po-new-due').value || null,
          note: bodyEl.querySelector('#po-new-note').value,
        });
        showToast(activeTab === 'test' ? 'Test added to Post Office!' : 'Task added to Post Office!');
        renderBoard();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    });

    bodyEl.querySelectorAll('[data-po-toggle]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const rect = btn.getBoundingClientRect();
        const updated = toggleTaskDone(btn.dataset.poToggle);
        if (updated.done) {
          spawnStarBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
          showToast('Yay! Moved to Completed.');
        } else {
          showToast('Moved back to pending.');
        }
        renderBoard();
      });
    });

    bodyEl.querySelectorAll('[data-po-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const task = state.tasks.find((t) => t.id === btn.dataset.poEdit);
        if (task) openEditTaskDialog(task, () => openPostOfficeModal({ initialTab: activeTab }));
      });
    });

    bodyEl.querySelectorAll('[data-po-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const task = state.tasks.find((t) => t.id === btn.dataset.poDelete);
        if (!task) return;
        openConfirmDialog({
          title: 'Delete checklist item?',
          message: `Remove "${task.title}"?`,
          onConfirm: () => {
            deleteTask(task.id);
            showToast('Item deleted.');
            openPostOfficeModal({ initialTab: activeTab });
          },
        });
      });
    });

    bodyEl.querySelector('#po-toggle-completed')?.addEventListener('click', () => {
      completedExpanded = !completedExpanded;
      renderBoard();
    });
  }

  renderBoard();
  modalEl.hidden = false;
  setTimeout(() => bodyEl.querySelector('#po-new-title')?.focus(), 0);
}

/**
 * Easy-to-use "Today" due-soon modal showing overdue, due today, and next 3 days!
 */
export function openTodayModal() {
  const state = getState();
  const activeSemester = getActiveSemester();
  if (!activeSemester) {
    showToast('Create a semester first to see what is due soon.');
    return;
  }

  const subjects = state.subjects.filter((s) => s.semesterId === activeSemester.id);
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const dueSoon = sortTasksByDueDate(
    state.tasks.filter((t) => {
      if (t.semesterId !== activeSemester.id || t.done || !t.dueDate) return false;
      const days = daysUntilLocal(t.dueDate);
      return days !== null && days <= 3;
    })
  );

  const upcomingExams = subjects
    .filter((s) => {
      if (!s.examDate) return false;
      const d = daysUntilLocal(s.examDate);
      return d !== null && d >= 0 && d <= 7;
    })
    .sort((a, b) => a.examDate.localeCompare(b.examDate));

  openDialog({
    title: 'Today & Due Soon',
    bodyHtml: `
      ${
        dueSoon.length === 0 && upcomingExams.length === 0
          ? `<p class="muted" style="margin:0">Nothing overdue or due in the next 3 days! Take a cosy breather or add dates in the Post Office. 🐾</p>`
          : ''
      }
      ${
        dueSoon.length > 0
          ? `<div class="stack-sm">
               <span class="field-label">Checklist items (overdue &amp; next 3 days)</span>
               <ul class="po-list">
                 ${dueSoon
                   .map((t) => {
                     const sub = t.subjectId ? subjectMap.get(t.subjectId) : null;
                     const due = formatDueMeta(t.dueDate, false);
                     return `
                       <li class="po-item ${due.cls === 'is-overdue' ? 'is-overdue' : due.cls === 'is-today' ? 'is-due-today' : ''}">
                         <button type="button" class="po-check-btn" data-today-tick="${escapeHtml(t.id)}" aria-label="Complete ${escapeHtml(t.title)}"></button>
                         <div class="po-item-body">
                           <div class="po-item-title">${escapeHtml(t.title)}</div>
                           <div class="po-item-meta">
                             <span class="badge-source">${t.kind === 'test' ? 'Test' : 'Pending'}</span>
                             ${sub ? `<span>${escapeHtml(sub.name)}</span>` : ''}
                             <span class="po-due-badge ${due.cls}">${escapeHtml(due.text)}</span>
                           </div>
                         </div>
                       </li>
                     `;
                   })
                   .join('')}
               </ul>
             </div>`
          : ''
      }
      ${
        upcomingExams.length > 0
          ? `<div class="stack-sm" style="margin-top:0.4rem">
               <span class="field-label">Exams within 7 days</span>
               <ul class="po-list">
                 ${upcomingExams
                   .map((s) => {
                     const d = daysUntilLocal(s.examDate);
                     return `
                       <li class="po-item">
                         <span class="colour-dot" data-colour="${escapeHtml(s.colour)}" style="margin-top:6px"></span>
                         <div class="po-item-body">
                           <div class="po-item-title">${escapeHtml(s.name)}</div>
                           <div class="po-item-meta"><span class="po-due-badge ${d === 0 ? 'is-today' : ''}">${d === 0 ? 'Today!' : `In ${d}d`} · ${escapeHtml(formatLocalDate(s.examDate))}</span></div>
                         </div>
                       </li>
                     `;
                   })
                   .join('')}
               </ul>
             </div>`
          : ''
      }
      <div class="modal-actions">
        <button type="button" class="btn" data-close-modal="dialog-modal">Close</button>
        <button type="button" class="btn btn-primary" id="today-open-po">Open Post Office</button>
      </div>
    `,
    onMount(bodyEl, close) {
      bodyEl.querySelectorAll('[data-today-tick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rect = btn.getBoundingClientRect();
          toggleTaskDone(btn.dataset.todayTick);
          spawnStarBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
          showToast('Nice! Marked completed.');
          openTodayModal();
        });
      });
      bodyEl.querySelector('#today-open-po')?.addEventListener('click', () => {
        close();
        openPostOfficeModal({ initialTab: 'pending' });
      });
    },
  });
}
