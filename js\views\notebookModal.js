/**
 * Letter-style Subject Notebook Modal.
 * Sections:
 *  - Class records   (saved in state.notebookEntries)
 *  - Pending work    (reads & writes DIRECTLY from state.tasks — same exact item as Post Office!)
 *  - Important points (saved in state.notebookEntries)
 *  - Free notes      (saved in state.notebookEntries)
 * Supports add, edit, delete (with confirm), search, local date stamps, and auto-save!
 */

import {
  addNotebookEntry,
  addTask,
  deleteNotebookEntry,
  deleteTask,
  getState,
  toggleTaskDone,
  updateNotebookEntry,
  updateTask,
} from '../store.js';
import { daysUntilLocal, formatLocalDate, formatLocalDateTime } from '../time.js';
import { escapeHtml, openConfirmDialog, openDialog, showToast } from '../ui.js';
import { spawnStarBurst } from './postOfficeModal.js';

const SECTIONS = [
  { id: 'class_records', label: 'Class records' },
  { id: 'pending_work', label: 'Pending work' },
  { id: 'important_points', label: 'Important points' },
  { id: 'free_notes', label: 'Free notes' },
];

let activeSection = 'class_records';
let selectedEntryId = null;
let searchText = '';
let saveTimer = null;

function formatDueText(dueDate, isDone) {
  if (!dueDate) return { text: 'No due date', cls: '' };
  const d = daysUntilLocal(dueDate);
  const label = formatLocalDate(dueDate);
  if (isDone) return { text: label, cls: '' };
  if (d < 0) return { text: `${Math.abs(d)}d overdue · ${label}`, cls: 'is-overdue' };
  if (d === 0) return { text: `Due today · ${label}`, cls: 'is-today' };
  if (d === 1) return { text: `Tomorrow · ${label}`, cls: '' };
  return { text: `In ${d}d · ${label}`, cls: '' };
}

export function openSubjectNotebookModal(subjectId, { initialSection = null } = {}) {
  const modalEl = document.getElementById('notebook-modal');
  const titleEl = document.getElementById('notebook-modal-title');
  const bodyEl = document.getElementById('notebook-modal-body');
  if (!modalEl || !titleEl || !bodyEl) return;

  if (initialSection) activeSection = initialSection;
  selectedEntryId = null;
  searchText = '';

  function render() {
    const state = getState();
    const subject = state.subjects.find((s) => s.id === subjectId);
    if (!subject) {
      modalEl.hidden = true;
      return;
    }

    titleEl.innerHTML = `<span class="nb-wax-seal" aria-hidden="true">✦</span><span>${escapeHtml(subject.name)} · Notebook</span>`;

    const query = searchText.trim().toLowerCase();

    const sectionEntries = state.notebookEntries
      .filter((n) => n.subjectId === subject.id && n.section === activeSection)
      .filter((n) =>
        !query
          ? true
          : `${n.title}\n${n.body}`.toLowerCase().includes(query)
      )
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));

    // Single source of truth for Pending work — exact same objects as Post Office!
    const pendingTasks = state.tasks
      .filter((t) => t.subjectId === subject.id && t.kind === 'pending')
      .filter((t) =>
        !query
          ? true
          : `${t.title}\n${t.note || ''}`.toLowerCase().includes(query)
      )
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return (a.createdAt || '').localeCompare(b.createdAt || '');
      });

    const pendingActiveCount = state.tasks.filter(
      (t) => t.subjectId === subject.id && t.kind === 'pending' && !t.done
    ).length;

    if (activeSection !== 'pending_work') {
      if (!selectedEntryId || !sectionEntries.some((e) => e.id === selectedEntryId)) {
        selectedEntryId = sectionEntries[0]?.id || null;
      }
    }

    const activeEntry =
      activeSection !== 'pending_work'
        ? sectionEntries.find((e) => e.id === selectedEntryId) || null
        : null;

    bodyEl.innerHTML = `
      <div class="nb-tabs" role="tablist" aria-label="Notebook sections">
        ${SECTIONS.map((s) => {
          const isAct = s.id === activeSection;
          const badge =
            s.id === 'pending_work' && pendingActiveCount > 0
              ? ` <span class="po-count-pill">${pendingActiveCount}</span>`
              : '';
          return `<button type="button" class="nb-tab ${isAct ? 'is-active' : ''}" role="tab" aria-selected="${isAct}" data-nb-tab="${s.id}">${s.label}${badge}</button>`;
        }).join('')}
      </div>

      <div class="nb-toolbar">
        <label class="sr-only" for="nb-search-input">Search notebook entries</label>
        <input id="nb-search-input" class="input nb-search" type="search" placeholder="Search ${activeSection === 'pending_work' ? 'pending work' : 'entries'}..." value="${escapeHtml(searchText)}" />
        ${
          activeSection !== 'pending_work'
            ? `<button type="button" class="btn btn-primary btn-sm" id="nb-new-entry-btn">+ New page</button>`
            : ''
        }
        <span class="nb-saved-status" id="nb-saved-status" aria-live="polite">Auto-save on</span>
      </div>

      ${
        activeSection === 'pending_work'
          ? `
            <p class="tiny-text" style="margin:0 0 0.65rem">Items added here are the <strong>exact same items</strong> shown in the Post Office — no copies!</p>
            <form id="nb-add-task-form" class="po-add-card form-stack" style="gap:0.55rem">
              <div id="nb-task-error" class="notice-error" hidden></div>
              <div class="field-grid-2">
                <div class="field">
                  <label for="nb-task-title">Pending task</label>
                  <input id="nb-task-title" class="input" type="text" placeholder="e.g. Lab Record 4" maxlength="100" required />
                </div>
                <div class="field">
                  <label for="nb-task-due">Due date (local)</label>
                  <input id="nb-task-due" class="input" type="date" />
                </div>
              </div>
              <div class="row-wrap">
                <input id="nb-task-note" class="input" style="flex:1" type="text" placeholder="Optional note..." maxlength="240" />
                <button type="submit" class="btn btn-primary btn-sm">+ Add pending</button>
              </div>
            </form>

            ${
              pendingTasks.length === 0
                ? `<p class="muted" style="text-align:center;margin:0.8rem 0">No matching pending work for ${escapeHtml(subject.name)}.</p>`
                : `<ul class="po-list">
                     ${pendingTasks
                       .map((t) => {
                         const due = formatDueText(t.dueDate, t.done);
                         const cls = t.done
                           ? 'is-done'
                           : due.cls === 'is-overdue'
                             ? 'is-overdue'
                             : due.cls === 'is-today'
                               ? 'is-due-today'
                               : '';
                         return `
                           <li class="po-item ${cls}">
                             <button type="button" class="po-check-btn ${t.done ? 'is-checked' : ''}" data-nb-toggle-task="${escapeHtml(t.id)}" aria-label="Toggle ${escapeHtml(t.title)}">${t.done ? '✓' : ''}</button>
                             <div class="po-item-body">
                               <div class="po-item-title">${escapeHtml(t.title)}</div>
                               <div class="po-item-meta">
                                 <span class="po-due-badge ${due.cls}">${escapeHtml(due.text)}</span>
                                 <span class="tiny-text">Synced with Post Office</span>
                               </div>
                               ${t.note ? `<p class="po-item-note">${escapeHtml(t.note)}</p>` : ''}
                             </div>
                             <div class="po-item-actions">
                               <button type="button" class="btn btn-sm btn-ghost" data-nb-edit-task="${escapeHtml(t.id)}">Edit</button>
                               <button type="button" class="btn btn-sm btn-ghost" data-nb-del-task="${escapeHtml(t.id)}" aria-label="Delete ${escapeHtml(t.title)}">✕</button>
                             </div>
                           </li>
                         `;
                       })
                       .join('')}
                   </ul>`
            }
          `
          : `
            <div class="nb-grid">
              <div>
                ${
                  sectionEntries.length === 0
                    ? `<p class="muted" style="margin:0.4rem 0">No pages yet. Click <strong>+ New page</strong> to start writing!</p>`
                    : `<ul class="nb-entry-list">
                         ${sectionEntries
                           .map(
                             (e) => `
                               <li>
                                 <button type="button" class="nb-entry-btn ${e.id === activeEntry?.id ? 'is-active' : ''}" data-nb-select="${escapeHtml(e.id)}">
                                   <span class="nb-entry-name">${escapeHtml(e.title)}</span>
                                   <span class="nb-entry-date">${escapeHtml(formatLocalDateTime(e.updatedAt || e.createdAt))}</span>
                                 </button>
                               </li>
                             `
                           )
                           .join('')}
                       </ul>`
                }
              </div>

              <div>
                ${
                  activeEntry
                    ? `<div class="nb-letter-page">
                         <label class="sr-only" for="nb-editor-title">Page title</label>
                         <input id="nb-editor-title" class="nb-letter-title" type="text" value="${escapeHtml(activeEntry.title)}" maxlength="120" placeholder="Letter heading..." />
                         <label class="sr-only" for="nb-editor-body">Page notes</label>
                         <textarea id="nb-editor-body" class="nb-letter-body" placeholder="Write your class notes, important points, or thoughts here — saved automatically!">${escapeHtml(activeEntry.body)}</textarea>
                         <div class="nb-letter-footer">
                           <span>Updated ${escapeHtml(formatLocalDateTime(activeEntry.updatedAt || activeEntry.createdAt))}</span>
                           <button type="button" class="btn btn-sm btn-ghost" id="nb-delete-entry-btn" style="color:#9e3d49">Delete page</button>
                         </div>
                       </div>`
                    : `<div class="nb-letter-page" style="align-items:center;justify-content:center;min-height:220px;text-align:center">
                         <p class="muted" style="margin:0">Select a page on the left or click <strong>+ New page</strong> to write a note for ${escapeHtml(subject.name)}.</p>
                       </div>`
                }
              </div>
            </div>
          `
      }
    `;

    // Wire section tabs
    bodyEl.querySelectorAll('[data-nb-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSection = btn.dataset.nbTab;
        selectedEntryId = null;
        render();
      });
    });

    // Wire search input (keep caret position!)
    const searchInput = bodyEl.querySelector('#nb-search-input');
    searchInput.addEventListener('input', () => {
      searchText = searchInput.value;
      const pos = searchInput.selectionStart;
      render();
      const ref = bodyEl.querySelector('#nb-search-input');
      if (ref) {
        ref.focus();
        ref.setSelectionRange(pos, pos);
      }
    });

    // New note page
    bodyEl.querySelector('#nb-new-entry-btn')?.addEventListener('click', () => {
      const created = addNotebookEntry({
        semesterId: subject.semesterId,
        subjectId: subject.id,
        section: activeSection,
        title: `New ${SECTIONS.find((s) => s.id === activeSection)?.label.slice(0, -1) || 'note'}`,
        body: '',
      });
      selectedEntryId = created.id;
      searchText = '';
      render();
      const titleInp = bodyEl.querySelector('#nb-editor-title');
      if (titleInp) {
        titleInp.focus();
        titleInp.select();
      }
    });

    // Select entry
    bodyEl.querySelectorAll('[data-nb-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedEntryId = btn.dataset.nbSelect;
        render();
      });
    });

    // Auto-save letter editor (title + body)
    if (activeEntry) {
      const titleInp = bodyEl.querySelector('#nb-editor-title');
      const bodyInp = bodyEl.querySelector('#nb-editor-body');
      const savedEl = bodyEl.querySelector('#nb-saved-status');

      const scheduleAutoSave = () => {
        if (savedEl) savedEl.textContent = 'Saving...';
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          updateNotebookEntry(
            activeEntry.id,
            { title: titleInp.value, body: bodyInp.value },
            { silent: true }
          );
          if (savedEl) savedEl.textContent = 'Saved ✓';
          const listBtn = bodyEl.querySelector(`[data-nb-select="${CSS.escape(activeEntry.id)}"] .nb-entry-name`);
          if (listBtn) listBtn.textContent = titleInp.value.trim() || 'Untitled note';
        }, 240);
      };

      titleInp.addEventListener('input', scheduleAutoSave);
      bodyInp.addEventListener('input', scheduleAutoSave);

      bodyEl.querySelector('#nb-delete-entry-btn').addEventListener('click', () => {
        openConfirmDialog({
          title: 'Delete notebook page?',
          message: `Remove "${activeEntry.title}" from ${subject.name}?`,
          onConfirm: () => {
            deleteNotebookEntry(activeEntry.id);
            selectedEntryId = null;
            showToast('Page deleted.');
            openSubjectNotebookModal(subjectId, { initialSection: activeSection });
          },
        });
      });
    }

    // Pending work form (saves straight into shared `state.tasks`!)
    bodyEl.querySelector('#nb-add-task-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const errBox = bodyEl.querySelector('#nb-task-error');
      errBox.hidden = true;
      try {
        addTask({
          semesterId: subject.semesterId,
          subjectId: subject.id,
          kind: 'pending',
          title: bodyEl.querySelector('#nb-task-title').value,
          dueDate: bodyEl.querySelector('#nb-task-due').value || null,
          note: bodyEl.querySelector('#nb-task-note').value,
        });
        showToast('Added! Also visible in the Post Office.');
        render();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    });

    bodyEl.querySelectorAll('[data-nb-toggle-task]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rect = btn.getBoundingClientRect();
        const updated = toggleTaskDone(btn.dataset.nbToggleTask);
        if (updated.done) {
          spawnStarBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
          showToast('Completed! Updated in Post Office too.');
        } else {
          showToast('Moved back to pending.');
        }
        render();
      });
    });

    bodyEl.querySelectorAll('[data-nb-edit-task]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const task = state.tasks.find((t) => t.id === btn.dataset.nbEditTask);
        if (!task) return;
        openDialog({
          title: 'Edit Pending Work',
          bodyHtml: `
            <form id="nb-edit-task-form" class="form-stack">
              <div class="field">
                <label for="nbet-title">Title</label>
                <input id="nbet-title" class="input" type="text" value="${escapeHtml(task.title)}" maxlength="100" required />
              </div>
              <div class="field">
                <label for="nbet-due">Due date</label>
                <input id="nbet-due" class="input" type="date" value="${escapeHtml(task.dueDate || '')}" />
              </div>
              <div class="field">
                <label for="nbet-note">Note</label>
                <textarea id="nbet-note" class="textarea" maxlength="400">${escapeHtml(task.note || '')}</textarea>
              </div>
              <div class="modal-actions">
                <button type="button" class="btn" data-close-modal="dialog-modal">Cancel</button>
                <button type="submit" class="btn btn-primary">Save</button>
              </div>
            </form>
          `,
          onMount(dEl, close) {
            dEl.querySelector('#nb-edit-task-form').addEventListener('submit', (ev) => {
              ev.preventDefault();
              updateTask(task.id, {
                title: dEl.querySelector('#nbet-title').value,
                dueDate: dEl.querySelector('#nbet-due').value || null,
                note: dEl.querySelector('#nbet-note').value,
              });
              close();
              showToast('Updated in notebook & Post Office!');
              openSubjectNotebookModal(subjectId, { initialSection: 'pending_work' });
            });
          },
        });
      });
    });

    bodyEl.querySelectorAll('[data-nb-del-task]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const task = state.tasks.find((t) => t.id === btn.dataset.nbDelTask);
        if (!task) return;
        openConfirmDialog({
          title: 'Delete pending work?',
          message: `Remove "${task.title}"? This also removes it from the Post Office.`,
          onConfirm: () => {
            deleteTask(task.id);
            showToast('Deleted.');
            openSubjectNotebookModal(subjectId, { initialSection: 'pending_work' });
          },
        });
      });
    });
  }

  render();
  modalEl.hidden = false;
}
