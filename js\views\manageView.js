/**
 * Stage 1 view: semesters, subjects, units CRUD (with manual status history),
 * simple recent logs list (with delete), Load sample semester, and JSON export/import.
 */

import {
  STATUS_LABELS,
  SUBJECT_COLOURS,
  getLatestStatusEntry,
  validateImportData,
} from '../schema.js';
import {
  addSemester,
  addSubject,
  addUnit,
  clearLoadWarning,
  deleteLog,
  deleteSemester,
  deleteSubject,
  deleteUnit,
  exportJSON,
  getActiveSemester,
  getState,
  importValidatedData,
  loadSampleSemester,
  setActiveSemester,
  setUnitStatusManual,
  updateSemester,
  updateSubject,
  updateUnit,
} from '../store.js';
import { formatLocalDate, formatLocalDateTime, formatMinutes, toLocalDateKey } from '../time.js';
import {
  escapeHtml,
  openConfirmDialog,
  openDialog,
  renderBrandCatIcon,
  showToast,
} from '../ui.js';
import { openQuickLogModal } from './logModal.js';
import { openSubjectNotebookModal } from './notebookModal.js';
import { openSubtopicsModal } from './subtopicsModal.js';

let importErrorMessage = null;

function renderSwatchPicker(name, selectedColour) {
  return `
    <div class="swatch-row">
      ${SUBJECT_COLOURS.map(
        (c) => `
          <label class="swatch-option ${c.id === selectedColour ? 'is-selected' : ''}" data-swatch-label="${c.id}">
            <input type="radio" name="${name}" value="${c.id}" ${c.id === selectedColour ? 'checked' : ''} />
            <span class="colour-dot" data-colour="${c.id}"></span>
            <span>${c.label}</span>
          </label>
        `
      ).join('')}
    </div>
  `;
}

function wireSwatchPicker(container) {
  container.querySelectorAll('.swatch-option input').forEach((input) => {
    input.addEventListener('change', () => {
      container.querySelectorAll('.swatch-option').forEach((lbl) => {
        lbl.classList.toggle('is-selected', lbl.dataset.swatchLabel === input.value && input.checked);
      });
    });
  });
}

function openAddSemesterDialog() {
  openDialog({
    title: 'New Semester',
    bodyHtml: `
      <form id="new-semester-form" class="form-stack">
        <div id="new-sem-error" class="notice-error" hidden></div>
        <div class="field">
          <label for="new-sem-name">Semester name</label>
          <input id="new-sem-name" class="input" type="text" placeholder="e.g. 3rd Semester Finals" maxlength="60" required />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn" data-close-modal="dialog-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">Create</button>
        </div>
      </form>
    `,
    onMount(bodyEl, close) {
      const form = bodyEl.querySelector('#new-semester-form');
      const errBox = bodyEl.querySelector('#new-sem-error');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
          addSemester(bodyEl.querySelector('#new-sem-name').value);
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

function openRenameSemesterDialog(semester) {
  openDialog({
    title: 'Edit Semester',
    bodyHtml: `
      <form id="edit-semester-form" class="form-stack">
        <div id="edit-sem-error" class="notice-error" hidden></div>
        <div class="field">
          <label for="edit-sem-name">Semester name</label>
          <input id="edit-sem-name" class="input" type="text" value="${escapeHtml(semester.name)}" maxlength="60" required />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn" data-close-modal="dialog-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </form>
    `,
    onMount(bodyEl, close) {
      const form = bodyEl.querySelector('#edit-semester-form');
      const errBox = bodyEl.querySelector('#edit-sem-error');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
          updateSemester(semester.id, bodyEl.querySelector('#edit-sem-name').value);
          close();
          showToast('Semester updated.');
        } catch (err) {
          errBox.textContent = err.message;
          errBox.hidden = false;
        }
      });
    },
  });
}

function openSubjectDialog({ semesterId, subject = null }) {
  const isEdit = Boolean(subject);
  const selectedColour = subject?.colour || SUBJECT_COLOURS[getState().subjects.length % SUBJECT_COLOURS.length].id;
  openDialog({
    title: isEdit ? 'Edit Subject' : 'Add Subject',
    bodyHtml: `
      <form id="subject-form" class="form-stack">
        <div id="subject-form-error" class="notice-error" hidden></div>
        <div class="field">
          <label for="sub-name">Subject name</label>
          <input id="sub-name" class="input" type="text" value="${escapeHtml(subject?.name || '')}" placeholder="e.g. Data Structures" maxlength="60" required />
        </div>
        <div class="field">
          <label for="sub-exam-date">Exam date (optional, local date)</label>
          <input id="sub-exam-date" class="input" type="date" value="${escapeHtml(subject?.examDate || '')}" />
        </div>
        <div class="field">
          <span class="field-label">District colour</span>
          ${renderSwatchPicker('sub-colour', selectedColour)}
        </div>
        <div class="modal-actions">
          <button type="button" class="btn" data-close-modal="dialog-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Save' : 'Add subject'}</button>
        </div>
      </form>
    `,
    onMount(bodyEl, close) {
      wireSwatchPicker(bodyEl);
      const form = bodyEl.querySelector('#subject-form');
      const errBox = bodyEl.querySelector('#subject-form-error');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = bodyEl.querySelector('#sub-name').value;
        const examDate = bodyEl.querySelector('#sub-exam-date').value || null;
        const colour = bodyEl.querySelector('input[name="sub-colour"]:checked')?.value || 'lavender';
        try {
          if (isEdit) {
            updateSubject(subject.id, { name, examDate, colour });
            showToast('Subject updated.');
          } else {
            addSubject({ semesterId, name, examDate, colour });
            showToast('Subject district added!');
          }
          close();
        } catch (err) {
          errBox.textContent = err.message;
          errBox.hidden = false;
        }
      });
    },
  });
}

function openRenameUnitDialog(unit) {
  openDialog({
    title: 'Edit Unit',
    bodyHtml: `
      <form id="edit-unit-form" class="form-stack">
        <div id="edit-unit-error" class="notice-error" hidden></div>
        <div class="field">
          <label for="edit-unit-title">Unit title</label>
          <input id="edit-unit-title" class="input" type="text" value="${escapeHtml(unit.title)}" maxlength="80" required />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn" data-close-modal="dialog-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </form>
    `,
    onMount(bodyEl, close) {
      const form = bodyEl.querySelector('#edit-unit-form');
      const errBox = bodyEl.querySelector('#edit-unit-error');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        try {
          updateUnit(unit.id, { title: bodyEl.querySelector('#edit-unit-title').value });
          close();
          showToast('Unit renamed.');
        } catch (err) {
          errBox.textContent = err.message;
          errBox.hidden = false;
        }
      });
    },
  });
}

function handleExport() {
  const json = exportJSON();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `purrfect-city-backup-${toLocalDateKey(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('JSON backup downloaded!');
}

function handleImportFile(file, onRender) {
  importErrorMessage = null;
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    let parsed;
    try {
      parsed = JSON.parse(String(reader.result));
    } catch {
      importErrorMessage = 'That file is not valid JSON. Your existing data is safe.';
      onRender();
      return;
    }

    const result = validateImportData(parsed);
    if (!result.ok) {
      importErrorMessage = `${result.error} Your existing data is safe.`;
      onRender();
      return;
    }

    const { summary } = result;
    onRender();
    openDialog({
      title: 'Import Backup?',
      bodyHtml: `
        <p class="muted" style="margin:0">This will replace your current Purrfect City data with:</p>
        <div class="import-summary">
          <div><strong>${summary.semesters}</strong> semester(s)</div>
          <div><strong>${summary.subjects}</strong> subject(s)</div>
          <div><strong>${summary.units}</strong> unit(s)</div>
          <div><strong>${summary.logs}</strong> log(s) (${formatMinutes(summary.totalMinutes)})</div>
          <div><strong>${summary.tasks || 0}</strong> checklist item(s)</div>
          <div><strong>${summary.notebookEntries || 0}</strong> notebook note(s)</div>
          <div><strong>${summary.relaxBooks ?? 0}</strong> K-drama book(s)</div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn" data-close-modal="dialog-modal">Cancel</button>
          <button type="button" class="btn btn-primary" id="confirm-import-btn">Replace data</button>
        </div>
      `,
      onMount(bodyEl, close) {
        bodyEl.querySelector('#confirm-import-btn').addEventListener('click', () => {
          importValidatedData(result.data);
          close();
          showToast('Backup imported successfully!');
        });
      },
    });
  };
  reader.onerror = () => {
    importErrorMessage = 'Could not read that file. Your existing data is safe.';
    onRender();
  };
  reader.readAsText(file);
}

function renderBackupPanel() {
  return `
    <section class="panel" aria-labelledby="backup-heading">
      <div class="panel-header">
        <h2 id="backup-heading" class="pixel-heading">Backup & Data</h2>
      </div>
      ${importErrorMessage ? `<div class="notice-error" style="margin-bottom:0.7rem">${escapeHtml(importErrorMessage)}</div>` : ''}
      <p class="tiny-text" style="margin:0 0 0.7rem">Saved automatically in your browser (localStorage). Export a JSON backup anytime.</p>
      <div class="row-wrap">
        <button type="button" class="btn btn-sm" id="export-json-btn">Export JSON</button>
        <label class="btn btn-sm file-label">
          Import JSON
          <input type="file" id="import-json-input" accept="application/json,.json" />
        </label>
        <button type="button" class="btn btn-sm btn-secondary" id="load-sample-btn">Load sample semester</button>
      </div>
    </section>
  `;
}

function renderRecentLogs(state, activeSemester) {
  const semesterLogs = state.logs
    .filter((l) => l.semesterId === activeSemester.id)
    .sort((a, b) => (Date.parse(b.loggedAt) || 0) - (Date.parse(a.loggedAt) || 0))
    .slice(0, 12);

  const subjectMap = new Map(state.subjects.map((s) => [s.id, s]));
  const unitMap = new Map(state.units.map((u) => [u.id, u]));

  return `
    <section class="panel" aria-labelledby="recent-logs-heading">
      <div class="panel-header">
        <h2 id="recent-logs-heading" class="pixel-heading">Recent Logs</h2>
        <span class="tiny-text">${semesterLogs.length} shown</span>
      </div>
      ${
        semesterLogs.length === 0
          ? `<p class="muted" style="margin:0">No study logs yet in this semester. Hit <strong>Quick log</strong> whenever you study — no pressure!</p>`
          : `<ul class="log-list">
              ${semesterLogs
                .map((log) => {
                  const sub = subjectMap.get(log.subjectId);
                  const unit = log.unitId ? unitMap.get(log.unitId) : null;
                  const unitLabel = unit ? unit.title : (log.unitTitle ? `${log.unitTitle} (removed)` : 'General study');
                  return `
                    <li class="log-item">
                      <div class="log-item-top">
                        <div class="stack-sm" style="gap:0.2rem;min-width:0">
                          <div class="row-wrap" style="gap:0.35rem">
                            <span class="colour-dot" data-colour="${escapeHtml(sub?.colour || 'lavender')}"></span>
                            <strong style="font-size:0.86rem">${escapeHtml(sub?.name || 'Subject')}</strong>
                            <span class="badge badge-${escapeHtml(log.status)}">${escapeHtml(STATUS_LABELS[log.status] || log.status)}</span>
                          </div>
                          <div class="tiny-text">
                            ${escapeHtml(unitLabel)} · <strong>${formatMinutes(log.minutes)}</strong> · ${escapeHtml(formatLocalDateTime(log.loggedAt))}
                          </div>
                        </div>
                        <button type="button" class="btn btn-ghost btn-sm" data-delete-log="${escapeHtml(log.id)}" aria-label="Delete log entry">Delete</button>
                      </div>
                      ${log.notes ? `<p class="log-notes">${escapeHtml(log.notes)}</p>` : ''}
                    </li>
                  `;
                })
                .join('')}
            </ul>`
      }
      <p class="tiny-text" style="margin:0.65rem 0 0">Full Cat Diary (with editing & filters) arrives in Stage 4.</p>
    </section>
  `;
}

export function renderManageView(root, loadWarning) {
  const state = getState();
  const activeSemester = getActiveSemester();

  const warningBanner = loadWarning
    ? `<div class="notice-banner" role="alert">
         <span>${escapeHtml(loadWarning)}</span>
         <button type="button" class="btn btn-sm" id="dismiss-warning-btn">Dismiss</button>
       </div>`
    : '';

  if (!activeSemester) {
    root.innerHTML = `
      ${warningBanner}
      <section class="empty-hero">
        <div class="empty-hero-icon">${renderBrandCatIcon()}</div>
        <h2>Welcome to Purrfect City!</h2>
        <p>Every semester is a cosy pixel neighbourhood. Start fresh with your own semester, or try a sample 3rd semester first.</p>
        <div class="row-wrap" style="justify-content:center">
          <button type="button" class="btn btn-primary" id="hero-new-semester">Create first semester</button>
          <button type="button" class="btn btn-secondary" id="load-sample-btn">Load sample semester</button>
        </div>
        <div style="margin-top:1.4rem;text-align:left">
          ${renderBackupPanel()}
        </div>
      </section>
    `;
    wireCommonActions(root, () => renderManageView(root, null));
    root.querySelector('#hero-new-semester')?.addEventListener('click', openAddSemesterDialog);
    return;
  }

  const subjects = state.subjects.filter((s) => s.semesterId === activeSemester.id);
  const semesterUnits = state.units.filter((u) => subjects.some((s) => s.id === u.subjectId));
  const doneCount = semesterUnits.filter((u) => u.status === 'done').length;

  root.innerHTML = `
    ${warningBanner}
    <div class="stage-grid">
      <div class="stack-lg">
        <section class="panel">
          <div class="row-between">
            <div>
              <h2 class="pixel-heading">${escapeHtml(activeSemester.name)}</h2>
              <p class="tiny-text" style="margin:0.2rem 0 0">${subjects.length} subject(s) · ${doneCount}/${semesterUnits.length} unit(s) done</p>
            </div>
            <button type="button" class="btn btn-primary" id="add-subject-btn">+ Add subject</button>
          </div>
        </section>

        ${
          subjects.length === 0
            ? `<section class="panel" style="text-align:center;padding:1.8rem 1rem">
                 <p class="muted" style="margin:0 0 0.9rem">No subjects in this semester yet. Add your first subject district!</p>
                 <button type="button" class="btn btn-secondary" id="empty-add-subject">+ Add your first subject</button>
               </section>`
            : subjects
                .map((sub) => {
                  const units = state.units
                    .filter((u) => u.subjectId === sub.id)
                    .sort((a, b) => (a.order || 0) - (b.order || 0));
                  const subDone = units.filter((u) => u.status === 'done').length;
                  const examText = sub.examDate ? `Exam: ${formatLocalDate(sub.examDate)}` : 'No exam date set';
                  return `
                    <article class="subject-card">
                      <div class="subject-card-head" data-colour="${escapeHtml(sub.colour)}">
                        <div>
                          <h3 class="subject-title">${escapeHtml(sub.name)}</h3>
                          <div class="subject-meta">${escapeHtml(examText)} · ${subDone}/${units.length} done</div>
                        </div>
                        <div class="row-wrap" style="gap:0.3rem">
                          <button type="button" class="btn btn-sm" data-notebook-subject="${escapeHtml(sub.id)}">Notebook</button>
                          <button type="button" class="btn btn-sm" data-log-subject="${escapeHtml(sub.id)}">+ Log</button>
                          <button type="button" class="btn btn-sm" data-edit-subject="${escapeHtml(sub.id)}">Edit</button>
                          <button type="button" class="btn btn-sm btn-ghost" data-delete-subject="${escapeHtml(sub.id)}" aria-label="Delete ${escapeHtml(sub.name)}">Delete</button>
                        </div>
                      </div>
                      <div class="subject-card-body">
                        ${
                          units.length === 0
                            ? `<p class="tiny-text" style="margin:0 0 0.3rem">No units yet — add one below.</p>`
                            : `<ul class="unit-list">
                                ${units
                                  .map((unit) => {
                                    const latest = getLatestStatusEntry(unit.statusHistory);
                                    const sourceBadge = latest
                                      ? `<span class="badge-source ${latest.source === 'manual' ? 'is-manual' : ''}" title="Latest status source">${latest.source}</span>`
                                      : '';
                                    return `
                                      <li class="unit-row">
                                        <div class="unit-info">
                                          <div class="unit-title">${escapeHtml(unit.title)}</div>
                                          <div class="unit-sub">
                                            <span class="badge badge-${escapeHtml(unit.status)}">${escapeHtml(STATUS_LABELS[unit.status])}</span>
                                            ${sourceBadge}
                                          </div>
                                        </div>
                                        <div class="unit-controls">
                                          <label class="sr-only" for="status-${escapeHtml(unit.id)}">Status for ${escapeHtml(unit.title)}</label>
                                          <select id="status-${escapeHtml(unit.id)}" class="select select-sm" data-manual-status="${escapeHtml(unit.id)}">
                                            <option value="not_started" ${unit.status === 'not_started' ? 'selected' : ''}>Not started</option>
                                            <option value="in_progress" ${unit.status === 'in_progress' ? 'selected' : ''}>In progress</option>
                                            <option value="done" ${unit.status === 'done' ? 'selected' : ''}>Done</option>
                                          </select>
                                          <button type="button" class="btn btn-sm" data-subtopics-unit="${escapeHtml(unit.id)}" title="Open subtopic checklist">
                                            Subtopics${Array.isArray(unit.subtopics) && unit.subtopics.length > 0 ? ` (${unit.subtopics.filter((s) => s.done).length}/${unit.subtopics.length})` : ''}
                                          </button>
                                          <button type="button" class="btn btn-sm" data-log-unit="${escapeHtml(unit.id)}" data-log-unit-subject="${escapeHtml(sub.id)}" title="Quick log this unit">+ Log</button>
                                          <button type="button" class="btn btn-sm btn-ghost" data-edit-unit="${escapeHtml(unit.id)}" aria-label="Edit unit ${escapeHtml(unit.title)}">Edit</button>
                                          <button type="button" class="btn btn-sm btn-ghost" data-delete-unit="${escapeHtml(unit.id)}" aria-label="Delete unit ${escapeHtml(unit.title)}">✕</button>
                                        </div>
                                      </li>
                                    `;
                                  })
                                  .join('')}
                              </ul>`
                        }
                        <form class="add-unit-form" data-add-unit-form="${escapeHtml(sub.id)}">
                          <label class="sr-only" for="new-unit-${escapeHtml(sub.id)}">Add unit to ${escapeHtml(sub.name)}</label>
                          <input id="new-unit-${escapeHtml(sub.id)}" class="input" type="text" placeholder="Add a unit..." maxlength="80" required />
                          <button type="submit" class="btn btn-sm btn-secondary">Add</button>
                        </form>
                      </div>
                    </article>
                  `;
                })
                .join('')
        }
      </div>

      <div class="stack-lg">
        ${renderRecentLogs(state, activeSemester)}

        <section class="panel" aria-labelledby="semesters-heading">
          <div class="panel-header">
            <h2 id="semesters-heading" class="pixel-heading">Semesters</h2>
            <button type="button" class="btn btn-sm btn-secondary" id="add-semester-btn">+ New</button>
          </div>
          <ul class="semester-list">
            ${state.semesters
              .map(
                (sem) => `
                  <li class="semester-item ${sem.id === activeSemester.id ? 'is-active' : ''}">
                    <button type="button" class="semester-item-btn" data-switch-semester="${escapeHtml(sem.id)}">${escapeHtml(sem.name)}</button>
                    <div class="row-wrap" style="gap:0.2rem">
                      <button type="button" class="btn btn-sm btn-ghost" data-edit-semester="${escapeHtml(sem.id)}">Edit</button>
                      <button type="button" class="btn btn-sm btn-ghost" data-delete-semester="${escapeHtml(sem.id)}" aria-label="Delete ${escapeHtml(sem.name)}">✕</button>
                    </div>
                  </li>
                `
              )
              .join('')}
          </ul>
        </section>

        ${renderBackupPanel()}
      </div>
    </div>
  `;

  wireCommonActions(root, () => renderManageView(root, null));

  root.querySelector('#add-subject-btn')?.addEventListener('click', () =>
    openSubjectDialog({ semesterId: activeSemester.id })
  );
  root.querySelector('#empty-add-subject')?.addEventListener('click', () =>
    openSubjectDialog({ semesterId: activeSemester.id })
  );
  root.querySelector('#add-semester-btn')?.addEventListener('click', openAddSemesterDialog);

  root.querySelectorAll('[data-switch-semester]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveSemester(btn.dataset.switchSemester));
  });

  root.querySelectorAll('[data-edit-semester]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sem = state.semesters.find((s) => s.id === btn.dataset.editSemester);
      if (sem) openRenameSemesterDialog(sem);
    });
  });

  root.querySelectorAll('[data-delete-semester]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sem = state.semesters.find((s) => s.id === btn.dataset.deleteSemester);
      if (!sem) return;
      const subIds = new Set(state.subjects.filter((s) => s.semesterId === sem.id).map((s) => s.id));
      const unitCount = state.units.filter((u) => subIds.has(u.subjectId)).length;
      const logCount = state.logs.filter((l) => l.semesterId === sem.id).length;
      openConfirmDialog({
        title: 'Delete Semester?',
        message: `Remove "${sem.name}" along with ${subIds.size} subject(s), ${unitCount} unit(s), and ${logCount} log(s)?`,
        onConfirm: () => {
          deleteSemester(sem.id);
          showToast('Semester deleted.');
        },
      });
    });
  });

  root.querySelectorAll('[data-edit-subject]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sub = state.subjects.find((s) => s.id === btn.dataset.editSubject);
      if (sub) openSubjectDialog({ semesterId: activeSemester.id, subject: sub });
    });
  });

  root.querySelectorAll('[data-delete-subject]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sub = state.subjects.find((s) => s.id === btn.dataset.deleteSubject);
      if (!sub) return;
      const unitCount = state.units.filter((u) => u.subjectId === sub.id).length;
      const logCount = state.logs.filter((l) => l.subjectId === sub.id).length;
      openConfirmDialog({
        title: 'Delete Subject?',
        message: `Remove "${sub.name}" along with ${unitCount} unit(s) and ${logCount} log(s)?`,
        onConfirm: () => {
          deleteSubject(sub.id);
          showToast('Subject deleted.');
        },
      });
    });
  });

  root.querySelectorAll('[data-notebook-subject]').forEach((btn) => {
    btn.addEventListener('click', () => openSubjectNotebookModal(btn.dataset.notebookSubject));
  });

  root.querySelectorAll('[data-log-subject]').forEach((btn) => {
    btn.addEventListener('click', () => openQuickLogModal({ subjectId: btn.dataset.logSubject }));
  });

  root.querySelectorAll('[data-subtopics-unit]').forEach((btn) => {
    btn.addEventListener('click', () => openSubtopicsModal(btn.dataset.subtopicsUnit));
  });

  root.querySelectorAll('[data-log-unit]').forEach((btn) => {
    btn.addEventListener('click', () =>
      openQuickLogModal({
        subjectId: btn.dataset.logUnitSubject,
        unitId: btn.dataset.logUnit,
      })
    );
  });

  root.querySelectorAll('[data-manual-status]').forEach((select) => {
    select.addEventListener('change', () => {
      try {
        setUnitStatusManual(select.dataset.manualStatus, select.value);
        showToast('Manual status saved.');
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  root.querySelectorAll('[data-edit-unit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const unit = state.units.find((u) => u.id === btn.dataset.editUnit);
      if (unit) openRenameUnitDialog(unit);
    });
  });

  root.querySelectorAll('[data-delete-unit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const unit = state.units.find((u) => u.id === btn.dataset.deleteUnit);
      if (!unit) return;
      openConfirmDialog({
        title: 'Delete Unit?',
        message: `Delete "${unit.title}"? Past study logs referencing it will be kept.`,
        onConfirm: () => {
          deleteUnit(unit.id);
          showToast('Unit deleted.');
        },
      });
    });
  });

  root.querySelectorAll('[data-add-unit-form]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('input');
      try {
        addUnit({ subjectId: form.dataset.addUnitForm, title: input.value });
        showToast('Unit added!');
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  root.querySelectorAll('[data-delete-log]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const log = state.logs.find((l) => l.id === btn.dataset.deleteLog);
      if (!log) return;
      openConfirmDialog({
        title: 'Delete Log Entry?',
        message: 'Remove this study log? Any manually set unit status will stay untouched.',
        onConfirm: () => {
          deleteLog(log.id);
          showToast('Log deleted.');
        },
      });
    });
  });
}

function wireCommonActions(root, onRender) {
  root.querySelector('#dismiss-warning-btn')?.addEventListener('click', () => {
    clearLoadWarning();
    onRender();
  });
  root.querySelector('#load-sample-btn')?.addEventListener('click', () => {
    loadSampleSemester();
    showToast('Sample 3rd semester loaded!');
  });
  root.querySelector('#export-json-btn')?.addEventListener('click', handleExport);
  root.querySelector('#import-json-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    handleImportFile(file, onRender);
  });
}
