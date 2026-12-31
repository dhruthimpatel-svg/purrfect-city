/**
 * Add / Edit / Delete House modal for 3D Purrfect City.
 * One house = one subject + exam date + cottage colour + 5 chapter names.
 * Extra units (>5) are NEVER hidden or deleted!
 */

import { SUBJECT_COLOURS } from '../schema.js';
import {
  addSemester,
  addSubject,
  addUnit,
  deleteSubject,
  getActiveSemester,
  getState,
  updateSubject,
  updateUnit,
} from '../store.js';
import { escapeHtml, openConfirmDialog, openDialog, showToast } from '../ui.js';
import { buildSubjectVisualMap } from './catRoster.js';

function renderColourSwatches(selected) {
  return `
    <div class="swatch-row">
      ${SUBJECT_COLOURS.map(
        (c) => `
          <label class="swatch-option ${c.id === selected ? 'is-selected' : ''}" data-house-swatch="${c.id}">
            <input type="radio" name="house-colour" value="${c.id}" ${c.id === selected ? 'checked' : ''} />
            <span class="colour-dot" data-colour="${c.id}"></span>
            <span>${c.label}</span>
          </label>
        `
      ).join('')}
    </div>
  `;
}

function wireColourSwatches(container) {
  container.querySelectorAll('input[name="house-colour"]').forEach((input) => {
    input.addEventListener('change', () => {
      container.querySelectorAll('[data-house-swatch]').forEach((lbl) => {
        lbl.classList.toggle('is-selected', lbl.dataset.houseSwatch === input.value && input.checked);
      });
    });
  });
}

const ITEM_HINT_NAMES = ['Book Stack', 'Yarn Basket', 'Cozy Lantern', 'Teapot & Cup', 'Treasure Chest'];

export function openAddHouseModal({ onCreated } = {}) {
  const state = getState();
  const activeSemester = getActiveSemester();
  const defaultColour = SUBJECT_COLOURS[state.subjects.length % SUBJECT_COLOURS.length].id;

  openDialog({
    title: 'Add a New House',
    bodyHtml: `
      <form id="add-house-form" class="form-stack">
        <div id="add-house-error" class="notice-error" hidden></div>

        ${
          !activeSemester
            ? `<div class="field">
                 <label for="house-sem-name">Semester name</label>
                 <input id="house-sem-name" class="input" type="text" value="My Semester" maxlength="60" required />
               </div>`
            : ''
        }

        <div class="field-grid-2">
          <div class="field">
            <label for="house-subject-name">Subject name</label>
            <input id="house-subject-name" class="input" type="text" placeholder="e.g. Algorithms" maxlength="60" required />
          </div>
          <div class="field">
            <label for="house-exam-date">Exam date (optional)</label>
            <input id="house-exam-date" class="input" type="date" />
          </div>
        </div>

        <div class="field">
          <label for="house-cat-name">Resident cat name (optional)</label>
          <input id="house-cat-name" class="input" type="text" placeholder="Leave blank for a surprise cat name" maxlength="32" />
        </div>

        <div class="field">
          <span class="field-label">Cottage &amp; neighbourhood colour</span>
          ${renderColourSwatches(defaultColour)}
        </div>

        <div class="field">
          <span class="field-label">5 chapters (inside the house)</span>
          <div class="stack-sm">
            ${ITEM_HINT_NAMES.map(
              (itemHint, idx) => `
                <input
                  class="input"
                  type="text"
                  data-chapter-input="${idx}"
                  placeholder="Chapter ${idx + 1} (${itemHint})"
                  maxlength="80"
                  required
                />
              `
            ).join('')}
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn" data-close-modal="dialog-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">Build house</button>
        </div>
      </form>
    `,
    onMount(bodyEl, close) {
      wireColourSwatches(bodyEl);
      const form = bodyEl.querySelector('#add-house-form');
      const errBox = bodyEl.querySelector('#add-house-error');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        errBox.hidden = true;
        try {
          let sem = getActiveSemester();
          if (!sem) {
            const semName = bodyEl.querySelector('#house-sem-name')?.value || 'My Semester';
            sem = addSemester(semName);
          }

          const name = bodyEl.querySelector('#house-subject-name').value;
          const catName = bodyEl.querySelector('#house-cat-name')?.value || null;
          const examDate = bodyEl.querySelector('#house-exam-date').value || null;
          const colour = bodyEl.querySelector('input[name="house-colour"]:checked')?.value || 'peach';
          const chapters = Array.from(bodyEl.querySelectorAll('[data-chapter-input]')).map((inp) =>
            inp.value.trim()
          );

          if (chapters.some((c) => !c)) {
            throw new Error('Please enter a name for all 5 chapters.');
          }

          const subject = addSubject({ semesterId: sem.id, name, catName, examDate, colour });
          for (const title of chapters) {
            addUnit({ subjectId: subject.id, title });
          }

          close();
          showToast(`Built "${subject.name}" house with its new cat!`);
          if (typeof onCreated === 'function') onCreated(subject);
        } catch (err) {
          errBox.textContent = err.message;
          errBox.hidden = false;
        }
      });
    },
  });
}

export function openEditHouseModal({ subject, onUpdated, onDeleted } = {}) {
  const state = getState();
  const realUnits = state.units
    .filter((u) => u.subjectId === subject.id)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const extraCount = Math.max(0, realUnits.length - 5);
  const semSubjects = state.subjects.filter((s) => s.semesterId === subject.semesterId);
  const currentCatName = buildSubjectVisualMap(semSubjects).get(subject.id)?.cat?.name || '';

  openDialog({
    title: `Edit ${subject.name}`,
    bodyHtml: `
      <form id="edit-house-form" class="form-stack">
        <div id="edit-house-error" class="notice-error" hidden></div>

        ${
          extraCount > 0
            ? `<div class="notice-banner" style="margin:0">
                 <span>This subject has <strong>${realUnits.length}</strong> chapters. The first 5 are shown below; the extra <strong>${extraCount}</strong> stay safe in Manage and inside the house!</span>
               </div>`
            : ''
        }

        <div class="field-grid-2">
          <div class="field">
            <label for="edit-house-name">Subject name</label>
            <input id="edit-house-name" class="input" type="text" value="${escapeHtml(subject.name)}" maxlength="60" required />
          </div>
          <div class="field">
            <label for="edit-house-exam">Exam date (optional)</label>
            <input id="edit-house-exam" class="input" type="date" value="${escapeHtml(subject.examDate || '')}" />
          </div>
        </div>

        <div class="field">
          <label for="edit-house-cat-name">Resident cat name</label>
          <input id="edit-house-cat-name" class="input" type="text" value="${escapeHtml(subject.catName || currentCatName)}" maxlength="32" placeholder="e.g. Mochi" />
        </div>

        <div class="field">
          <span class="field-label">Cottage &amp; neighbourhood colour</span>
          ${renderColourSwatches(subject.colour || 'peach')}
        </div>

        <div class="field">
          <span class="field-label">5 chapters (inside the house)</span>
          <div class="stack-sm">
            ${ITEM_HINT_NAMES.map((itemHint, idx) => {
              const u = realUnits[idx];
              return `
                <input
                  class="input"
                  type="text"
                  data-edit-chapter-idx="${idx}"
                  data-edit-unit-id="${escapeHtml(u?.id || '')}"
                  value="${escapeHtml(u?.title || '')}"
                  placeholder="Chapter ${idx + 1} (${itemHint})"
                  maxlength="80"
                />
              `;
            }).join('')}
          </div>
        </div>

        <div class="row-between" style="margin-top:0.4rem">
          <button type="button" class="btn btn-danger btn-sm" id="delete-house-trigger">Delete house</button>
          <div class="row-wrap" style="gap:0.45rem">
            <button type="button" class="btn" data-close-modal="dialog-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">Save changes</button>
          </div>
        </div>
      </form>
    `,
    onMount(bodyEl, close) {
      wireColourSwatches(bodyEl);
      const form = bodyEl.querySelector('#edit-house-form');
      const errBox = bodyEl.querySelector('#edit-house-error');

      bodyEl.querySelector('#delete-house-trigger').addEventListener('click', () => {
        const unitCount = state.units.filter((u) => u.subjectId === subject.id).length;
        const logCount = state.logs.filter((l) => l.subjectId === subject.id).length;
        close();
        openConfirmDialog({
          title: `Delete "${subject.name}" house?`,
          message: `This will permanently remove "${subject.name}" along with ${unitCount} chapter(s) and ${logCount} study log(s).`,
          confirmLabel: 'Delete house',
          danger: true,
          onConfirm: () => {
            deleteSubject(subject.id);
            showToast(`Removed "${subject.name}".`);
            if (typeof onDeleted === 'function') onDeleted(subject);
          },
        });
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        errBox.hidden = true;
        try {
          const name = bodyEl.querySelector('#edit-house-name').value;
          const catName = bodyEl.querySelector('#edit-house-cat-name')?.value.trim() || null;
          const examDate = bodyEl.querySelector('#edit-house-exam').value || null;
          const colour = bodyEl.querySelector('input[name="house-colour"]:checked')?.value || subject.colour;

          updateSubject(subject.id, { name, catName, examDate, colour });

          bodyEl.querySelectorAll('[data-edit-chapter-idx]').forEach((inp) => {
            const title = inp.value.trim();
            const unitId = inp.dataset.editUnitId;
            if (!title) return;
            if (unitId) {
              updateUnit(unitId, { title });
            } else {
              addUnit({ subjectId: subject.id, title });
            }
          });

          close();
          showToast('House updated!');
          if (typeof onUpdated === 'function') onUpdated(subject);
        } catch (err) {
          errBox.textContent = err.message;
          errBox.hidden = false;
        }
      });
    },
  });
}
