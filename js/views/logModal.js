/**
 * Quick Log modal: log subject, unit, minutes, status (in progress / done), and notes.
 */

import { addLog, getActiveSemester, getState } from '../store.js';
import { closeModal, escapeHtml, openModal, showToast } from '../ui.js';

const MINUTE_PRESETS = [15, 25, 45, 60];

export function openQuickLogModal({ subjectId = null, unitId = null } = {}) {
  const state = getState();
  const activeSemester = getActiveSemester();
  if (!activeSemester) {
    showToast('Create a semester first to start logging!');
    return;
  }

  const subjects = state.subjects.filter((s) => s.semesterId === activeSemester.id);
  if (subjects.length === 0) {
    showToast('Add a subject first so you can log study time!');
    return;
  }

  const defaultSubjectId =
    (subjectId && subjects.some((s) => s.id === subjectId) && subjectId) ||
    (state.settings.lastSubjectId && subjects.some((s) => s.id === state.settings.lastSubjectId) && state.settings.lastSubjectId) ||
    subjects[0].id;

  const form = document.getElementById('log-form');
  if (!form) return;

  const buildUnitOptions = (selectedSubjectId, selectedUnitId) => {
    const units = state.units
      .filter((u) => u.subjectId === selectedSubjectId)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    const options = [`<option value="">General study (no specific unit)</option>`];
    for (const u of units) {
      const sel = u.id === selectedUnitId ? 'selected' : '';
      options.push(`<option value="${escapeHtml(u.id)}" ${sel}>${escapeHtml(u.title)}</option>`);
    }
    return options.join('');
  };

  form.innerHTML = `
    <div id="log-form-error" class="notice-error" hidden></div>

    <div class="field">
      <label for="log-subject">Subject</label>
      <select id="log-subject" class="select" required>
        ${subjects
          .map(
            (s) =>
              `<option value="${escapeHtml(s.id)}" ${s.id === defaultSubjectId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`
          )
          .join('')}
      </select>
    </div>

    <div class="field">
      <label for="log-unit">Unit</label>
      <select id="log-unit" class="select">
        ${buildUnitOptions(defaultSubjectId, unitId)}
      </select>
    </div>

    <div class="field">
      <label for="log-minutes">Minutes studied</label>
      <input id="log-minutes" class="input" type="number" min="1" max="1440" value="25" required />
      <div class="chip-row" aria-label="Quick minute presets">
        ${MINUTE_PRESETS.map(
          (m) =>
            `<button type="button" class="chip ${m === 25 ? 'is-selected' : ''}" data-minute-preset="${m}">${m}m</button>`
        ).join('')}
      </div>
    </div>

    <fieldset class="field" style="border:0;margin:0;padding:0">
      <legend class="field-label">Status</legend>
      <div class="segmented" role="radiogroup">
        <label class="segmented-option is-selected" data-status="in_progress">
          <input type="radio" name="log-status" value="in_progress" checked />
          In progress
        </label>
        <label class="segmented-option" data-status="done">
          <input type="radio" name="log-status" value="done" />
          Done
        </label>
      </div>
    </fieldset>

    <div class="field">
      <label for="log-notes">Notes (optional)</label>
      <textarea id="log-notes" class="textarea" placeholder="What did you cover? Any tricky bits to revisit?"></textarea>
    </div>

    <div class="modal-actions">
      <button type="button" class="btn" data-close-modal="log-modal">Cancel</button>
      <button type="submit" class="btn btn-primary">Save log</button>
    </div>
  `;

  const subjectSelect = form.querySelector('#log-subject');
  const unitSelect = form.querySelector('#log-unit');
  const minutesInput = form.querySelector('#log-minutes');
  const errorBox = form.querySelector('#log-form-error');

  subjectSelect.addEventListener('change', () => {
    unitSelect.innerHTML = buildUnitOptions(subjectSelect.value, null);
  });

  form.querySelectorAll('[data-minute-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.minutePreset;
      minutesInput.value = val;
      form.querySelectorAll('[data-minute-preset]').forEach((b) =>
        b.classList.toggle('is-selected', b === btn)
      );
    });
  });

  minutesInput.addEventListener('input', () => {
    form.querySelectorAll('[data-minute-preset]').forEach((b) =>
      b.classList.toggle('is-selected', b.dataset.minutePreset === minutesInput.value)
    );
  });

  form.querySelectorAll('input[name="log-status"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      form.querySelectorAll('.segmented-option').forEach((lbl) => {
        lbl.classList.toggle('is-selected', lbl.dataset.status === radio.value && radio.checked);
      });
    });
  });

  form.onsubmit = (e) => {
    e.preventDefault();
    errorBox.hidden = true;
    const status = form.querySelector('input[name="log-status"]:checked')?.value || 'in_progress';
    try {
      addLog({
        subjectId: subjectSelect.value,
        unitId: unitSelect.value || null,
        minutes: minutesInput.value,
        status,
        notes: form.querySelector('#log-notes').value,
      });
      closeModal('log-modal');
      showToast(status === 'done' ? 'Purrfect! Unit logged as done.' : 'Study session saved!');
    } catch (err) {
      errorBox.textContent = err.message;
      errorBox.hidden = false;
    }
  };

  openModal('log-modal');
}
