/**
 * Letter-style Subtopic Checklist Modal for any house module/chapter.
 * - Starts empty; add one subtopic or paste multiple lines at once
 * - Add, edit, delete (with Undo!), and reorder (Up/Down)
 * - Ticking triggers a burst of stars (respects reduced motion)
 * - Shows progress ("3 of 8 done") +Resting / Softly glowing / Sparkling state
 * - Automatically saves to localStorage; leaves existing module status untouched
 *   until a subtopic is changed.
 */

import {
  addSubtopics,
  deleteSubtopic,
  getState,
  moveSubtopic,
  restoreSubtopic,
  setUnitStatusManual,
  toggleSubtopic,
  updateSubtopic,
} from '../store.js';
import { escapeHtml, showToast } from '../ui.js';
import { openQuickLogModal } from './logModal.js';
import { spawnStarBurst } from './postOfficeModal.js';

let editingSubtopicId = null;
let undoRecord = null;
let undoTimer = null;

function getItemVisualMeta(status) {
  if (status === 'done') return { label: 'Sparkling · Done', cls: 'is-done' };
  if (status === 'in_progress') return { label: 'Softly glowing · In progress', cls: 'is-in_progress' };
  return { label: 'Resting · Not started', cls: 'is-not_started' };
}

export function openSubtopicsModal(unitId, { itemLabel = 'Chapter Item' } = {}) {
  const modalEl = document.getElementById('subtopics-modal');
  const titleEl = document.getElementById('subtopics-modal-title');
  const bodyEl = document.getElementById('subtopics-modal-body');
  if (!modalEl || !titleEl || !bodyEl) return;

  editingSubtopicId = null;
  undoRecord = null;
  if (undoTimer) {
    clearTimeout(undoTimer);
    undoTimer = null;
  }

  function render() {
    const state = getState();
    const unit = state.units.find((u) => u.id === unitId);
    if (!unit) {
      modalEl.hidden = true;
      return;
    }
    const subject = state.subjects.find((s) => s.id === unit.subjectId);
    const subtopics = Array.isArray(unit.subtopics) ? unit.subtopics : [];
    const doneCount = subtopics.filter((s) => s.done).length;
    const totalCount = subtopics.length;
    const pct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);
    const vis = getItemVisualMeta(unit.status);

    titleEl.innerHTML = `<span class="nb-wax-seal" aria-hidden="true">✎</span><span>${escapeHtml(unit.title)}</span>`;

    bodyEl.innerHTML = `
      <div class="st-progress-row">
        <div class="stack-sm" style="gap:0.12rem">
          <span class="st-progress-text" id="st-progress-text">
            ${totalCount === 0 ? 'No subtopics yet' : `${doneCount} of ${totalCount} done`}
          </span>
          <span class="tiny-text">${escapeHtml(subject?.name || '')} · ${escapeHtml(itemLabel)}</span>
        </div>
        <span class="st-state-pill ${vis.cls}">${escapeHtml(vis.label)}</span>
      </div>

      ${
        totalCount > 0
          ? `<div class="st-progress-track" aria-label="Subtopic progress ${pct}%">
               <div class="st-progress-fill" style="width:${pct}%"></div>
             </div>`
          : ''
      }

      <form id="st-add-form" class="st-add-box">
        <div id="st-add-error" class="notice-error" hidden></div>
        <label class="sr-only" for="st-add-textarea">Add one or paste multiple subtopics</label>
        <textarea
          id="st-add-textarea"
          class="st-add-input"
          placeholder="Type a subtopic, or paste several lines at once..."
          rows="2"
        ></textarea>
        <div class="row-between">
          <span class="tiny-text">Enter adds one · paste multiple lines to add them all</span>
          <button type="submit" class="btn btn-primary btn-sm">+ Add</button>
        </div>
      </form>

      ${
        undoRecord
          ? `<div class="st-undo-banner" role="status">
               <span>Deleted "<strong>${escapeHtml(undoRecord.item.title)}</strong>"</span>
               <button type="button" class="btn btn-sm" id="st-undo-btn">Undo</button>
             </div>`
          : ''
      }

      ${
        totalCount === 0
          ? `<div class="st-empty">Start empty and type your own subtopics for <strong>${escapeHtml(unit.title)}</strong> above — saved automatically!</div>`
          : `<ul class="st-letter-list" aria-label="Subtopics for ${escapeHtml(unit.title)}">
               ${subtopics
                 .map((st, idx) => {
                   const isEditing = editingSubtopicId === st.id;
                   return `
                     <li class="st-row ${st.done ? 'is-done' : ''}">
                       <button
                         type="button"
                         class="po-check-btn ${st.done ? 'is-checked' : ''}"
                         data-st-toggle="${escapeHtml(st.id)}"
                         aria-label="${st.done ? `Untick ${escapeHtml(st.title)}` : `Complete ${escapeHtml(st.title)}`}"
                       >${st.done ? '✓' : ''}</button>
                       ${
                         isEditing
                           ? `<input type="text" class="st-row-edit-input" data-st-edit-input="${escapeHtml(st.id)}" value="${escapeHtml(st.title)}" maxlength="120" />
                              <button type="button" class="btn btn-sm btn-primary" data-st-save-edit="${escapeHtml(st.id)}">Save</button>
                              <button type="button" class="btn btn-sm btn-ghost" data-st-cancel-edit>Cancel</button>`
                           : `<span class="st-row-title">${escapeHtml(st.title)}</span>
                              <div class="st-row-actions">
                                <button type="button" class="st-icon-btn" data-st-move="${escapeHtml(st.id)}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} title="Move up" aria-label="Move ${escapeHtml(st.title)} up">↑</button>
                                <button type="button" class="st-icon-btn" data-st-move="${escapeHtml(st.id)}" data-dir="1" ${idx === totalCount - 1 ? 'disabled' : ''} title="Move down" aria-label="Move ${escapeHtml(st.title)} down">↓</button>
                                <button type="button" class="st-icon-btn" data-st-edit="${escapeHtml(st.id)}" title="Edit" aria-label="Edit ${escapeHtml(st.title)}">✎</button>
                                <button type="button" class="st-icon-btn" data-st-delete="${escapeHtml(st.id)}" title="Delete" aria-label="Delete ${escapeHtml(st.title)}">✕</button>
                              </div>`
                       }
                     </li>
                   `;
                 })
                 .join('')}
             </ul>`
      }

      <div class="st-footer">
        <div class="row-wrap" style="gap:0.4rem">
          <label class="sr-only" for="st-manual-status">Manual status override</label>
          <select id="st-manual-status" class="select select-sm">
            <option value="not_started" ${unit.status === 'not_started' ? 'selected' : ''}>Resting (Not started)</option>
            <option value="in_progress" ${unit.status === 'in_progress' ? 'selected' : ''}>Softly glowing (In progress)</option>
            <option value="done" ${unit.status === 'done' ? 'selected' : ''}>Sparkling (Done)</option>
          </select>
        </div>
        <div class="row-wrap" style="gap:0.45rem">
          <button type="button" class="btn btn-sm" id="st-log-study-btn">+ Log study</button>
          <button type="button" class="btn btn-sm btn-primary" data-close-modal="subtopics-modal">Done</button>
        </div>
      </div>
    `;

    // Add form (supports Enter for single add, Shift+Enter for newline, or pasting multi-line text!)
    const addForm = bodyEl.querySelector('#st-add-form');
    const textarea = bodyEl.querySelector('#st-add-textarea');
    const errBox = bodyEl.querySelector('#st-add-error');

    const submitAdd = () => {
      errBox.hidden = true;
      try {
        const added = addSubtopics(unitId, textarea.value);
        textarea.value = '';
        showToast(added.length > 1 ? `Added ${added.length} subtopics!` : 'Subtopic added.');
        render();
        bodyEl.querySelector('#st-add-textarea')?.focus();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    };

    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      submitAdd();
    });

    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitAdd();
      }
    });

    // Tick / untick with star burst!
    bodyEl.querySelectorAll('[data-st-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rect = btn.getBoundingClientRect();
        const { subtopic } = toggleSubtopic(unitId, btn.dataset.stToggle);
        if (subtopic.done) {
          spawnStarBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
        render();
      });
    });

    // Reorder up / down
    bodyEl.querySelectorAll('[data-st-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        moveSubtopic(unitId, btn.dataset.stMove, Number(btn.dataset.dir));
        render();
      });
    });

    // Inline edit
    bodyEl.querySelectorAll('[data-st-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        editingSubtopicId = btn.dataset.stEdit;
        render();
        const inp = bodyEl.querySelector(`[data-st-edit-input="${CSS.escape(editingSubtopicId)}"]`);
        if (inp) {
          inp.focus();
          inp.select();
        }
      });
    });

    bodyEl.querySelectorAll('[data-st-save-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.stSaveEdit;
        const inp = bodyEl.querySelector(`[data-st-edit-input="${CSS.escape(id)}"]`);
        try {
          updateSubtopic(unitId, id, { title: inp.value });
          editingSubtopicId = null;
          render();
        } catch (err) {
          showToast(err.message);
        }
      });
    });

    bodyEl.querySelectorAll('[data-st-edit-input]').forEach((inp) => {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          bodyEl.querySelector(`[data-st-save-edit="${CSS.escape(inp.dataset.stEditInput)}"]`)?.click();
        } else if (e.key === 'Escape') {
          e.stopPropagation();
          editingSubtopicId = null;
          render();
        }
      });
    });

    bodyEl.querySelector('[data-st-cancel-edit]')?.addEventListener('click', () => {
      editingSubtopicId = null;
      render();
    });

    // Delete with Undo banner!
    bodyEl.querySelectorAll('[data-st-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = deleteSubtopic(unitId, btn.dataset.stDelete);
        if (!rec) return;
        undoRecord = rec;
        if (undoTimer) clearTimeout(undoTimer);
        undoTimer = setTimeout(() => {
          undoRecord = null;
          if (!modalEl.hidden) render();
        }, 8000);
        render();
      });
    });

    // Undo deleted subtopic
    bodyEl.querySelector('#st-undo-btn')?.addEventListener('click', () => {
      if (!undoRecord) return;
      restoreSubtopic(unitId, undoRecord);
      undoRecord = null;
      if (undoTimer) {
        clearTimeout(undoTimer);
        undoTimer = null;
      }
      showToast('Subtopic restored!');
      render();
    });

    // Manual status selector
    bodyEl.querySelector('#st-manual-status').addEventListener('change', (e) => {
      setUnitStatusManual(unitId, e.target.value);
      showToast('Status updated.');
      render();
    });

    // Quick log button
    bodyEl.querySelector('#st-log-study-btn').addEventListener('click', () => {
      openQuickLogModal({ subjectId: unit.subjectId, unitId: unit.id });
    });
  }

  render();
  modalEl.hidden = false;
  setTimeout(() => bodyEl.querySelector('#st-add-textarea')?.focus(), 0);
}
