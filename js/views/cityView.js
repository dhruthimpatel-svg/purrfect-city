/**
 * Stage 2: Cosy pixel neighbourhood City View with Mayor Cat and cat houses.
 */

import { STATUS_LABELS, getLatestStatusEntry } from '../schema.js';
import { getActiveSemester, getState, setUnitStatusManual } from '../store.js';
import { renderMayorCatSprite, renderTinyTreeSprite, renderUnitSprite } from '../sprites.js';
import { formatLocalDate } from '../time.js';
import { escapeHtml, openDialog, renderBrandCatIcon, showToast } from '../ui.js';
import { openQuickLogModal } from './logModal.js';

function getDefaultGreeting(doneCount, totalUnits) {
  const hour = new Date().getHours();
  const timeGreeting =
    hour < 12 ? 'Good morning!' : hour < 17 ? 'Good afternoon!' : 'Cosy evening!';

  if (totalUnits === 0) {
    return `${timeGreeting} Add a few units in Manage to lay down grass plots for our cat city.`;
  }
  if (doneCount === totalUnits) {
    return `${timeGreeting} Every single plot in this neighbourhood is a finished cat house! Meow-velous!`;
  }
  if (doneCount === 0) {
    return `${timeGreeting} Your plots are waiting warmly — finish any unit to build your very first cat house!`;
  }
  return `${timeGreeting} ${doneCount} cat house${doneCount === 1 ? ' is' : 's are'} glowing in the neighbourhood. Take it one paw step at a time!`;
}

export function getMayorMessage(lastEvent, doneCount, totalUnits) {
  switch (lastEvent?.type) {
    case 'sample:load':
      return 'Meow-come to the sample neighbourhood! Click any cat house or plot to inspect it, or switch to Manage to add your own.';
    case 'log:add':
      return lastEvent.log?.status === 'done'
        ? 'Purr-fection! A brand-new cat house with ears and a tail just popped up. Time for a gentle stretch!'
        : 'Nice study session! Your cardboard box fort is looking cosier already.';
    case 'log:delete':
      return 'Entry tidied up! Any manually set house statuses stayed right where you put them.';
    case 'unit:status':
      if (lastEvent.status === 'done') {
        return 'Meow! A shiny new cat house is built — its ears and tail look extra proud today!';
      }
      if (lastEvent.status === 'in_progress') {
        return 'Box fort under construction! No rush at all — cats never leave.';
      }
      return 'Plot cleared peacefully. Ready whenever you feel like visiting it again!';
    case 'unit:add':
      return 'A fresh grass plot is waiting in the district!';
    case 'subject:add':
      return 'New pastel district zoned! Ready for future cat houses.';
    case 'semester:add':
      return 'Welcome to a brand-new neighbourhood! Every cosy city starts with one paw print.';
    case 'data:import':
      return 'Welcome back! Your whole cat neighbourhood unpacked safe and sound.';
    default:
      return getDefaultGreeting(doneCount, totalUnits);
  }
}

function openUnitDetailDialog({ unit, subject, onUpdate }) {
  const latest = getLatestStatusEntry(unit.statusHistory);
  openDialog({
    title: unit.title,
    bodyHtml: `
      <div class="detail-preview">
        ${renderUnitSprite(unit.status, subject.colour)}
        <div class="stack-sm" style="gap:0.35rem;min-width:0">
          <div class="row-wrap" style="gap:0.35rem">
            <span class="colour-dot" data-colour="${escapeHtml(subject.colour)}"></span>
            <strong style="font-size:0.86rem">${escapeHtml(subject.name)}</strong>
          </div>
          <div class="row-wrap" style="gap:0.35rem">
            <span class="badge badge-${escapeHtml(unit.status)}">${escapeHtml(STATUS_LABELS[unit.status])}</span>
            ${
              latest
                ? `<span class="badge-source ${latest.source === 'manual' ? 'is-manual' : ''}">${latest.source}</span>`
                : ''
            }
          </div>
          <span class="tiny-text">Manual status changes stay saved even if logs are edited or deleted.</span>
        </div>
      </div>

      <div class="field">
        <label for="detail-status-select">Change status manually</label>
        <select id="detail-status-select" class="select">
          <option value="not_started" ${unit.status === 'not_started' ? 'selected' : ''}>Not started (grass plot)</option>
          <option value="in_progress" ${unit.status === 'in_progress' ? 'selected' : ''}>In progress (box fort)</option>
          <option value="done" ${unit.status === 'done' ? 'selected' : ''}>Done (cat house!)</option>
        </select>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn" data-close-modal="dialog-modal">Close</button>
        <button type="button" class="btn btn-primary" id="detail-log-btn">+ Log study session</button>
      </div>
    `,
    onMount(bodyEl, close) {
      bodyEl.querySelector('#detail-status-select').addEventListener('change', (e) => {
        setUnitStatusManual(unit.id, e.target.value);
        showToast(e.target.value === 'done' ? 'New cat house built!' : 'Status saved.');
        close();
        if (onUpdate) onUpdate();
      });
      bodyEl.querySelector('#detail-log-btn').addEventListener('click', () => {
        close();
        openQuickLogModal({ subjectId: subject.id, unitId: unit.id });
      });
    },
  });
}

export function renderCityView(root, { lastEvent, onSwitchTab, onLoadSample, onCreateSemester }) {
  const state = getState();
  const activeSemester = getActiveSemester();

  if (!activeSemester) {
    root.innerHTML = `
      <section class="empty-hero">
        <div class="empty-hero-icon">${renderBrandCatIcon()}</div>
        <h2>Welcome to Purrfect City!</h2>
        <p>Every semester is a cosy pixel neighbourhood. Start fresh with your own semester, or load a sample 3rd semester to see your cat houses right away.</p>
        <div class="row-wrap" style="justify-content:center">
          <button type="button" class="btn btn-primary" id="city-new-semester">Create first semester</button>
          <button type="button" class="btn btn-secondary" id="city-load-sample">Load sample semester</button>
        </div>
      </section>
    `;
    root.querySelector('#city-new-semester')?.addEventListener('click', onCreateSemester);
    root.querySelector('#city-load-sample')?.addEventListener('click', onLoadSample);
    return;
  }

  const subjects = state.subjects.filter((s) => s.semesterId === activeSemester.id);
  const semesterUnits = state.units.filter((u) => subjects.some((s) => s.id === u.subjectId));
  const doneCount = semesterUnits.filter((u) => u.status === 'done').length;
  const inProgressCount = semesterUnits.filter((u) => u.status === 'in_progress').length;
  const mayorText = getMayorMessage(lastEvent, doneCount, semesterUnits.length);

  root.innerHTML = `
    <div class="city-shell">
      <section class="mayor-banner" aria-label="Mayor Cat message">
        <div class="mayor-avatar" aria-hidden="true">
          ${renderMayorCatSprite()}
        </div>
        <div class="mayor-bubble">
          <p class="mayor-name">Mayor Mochi</p>
          <p class="mayor-text">${escapeHtml(mayorText)}</p>
          <div class="mayor-stats">
            <span class="badge badge-done">${doneCount} cat house${doneCount === 1 ? '' : 's'}</span>
            <span class="badge badge-in_progress">${inProgressCount} box fort${inProgressCount === 1 ? '' : 's'}</span>
            <span class="badge badge-not_started">${semesterUnits.length - doneCount - inProgressCount} grass plot${semesterUnits.length - doneCount - inProgressCount === 1 ? '' : 's'}</span>
          </div>
        </div>
      </section>

      <div class="city-toolbar">
        <div>
          <h2 class="pixel-heading">${escapeHtml(activeSemester.name)}</h2>
          <p class="tiny-text" style="margin:0.15rem 0 0">${subjects.length} district${subjects.length === 1 ? '' : 's'} · Click any plot or cat house to update it</p>
        </div>
        <div class="legend-row" aria-label="Map legend">
          <span class="legend-item"><span class="legend-swatch is-done"></span>Cat house (done)</span>
          <span class="legend-item"><span class="legend-swatch is-progress"></span>Box fort (in progress)</span>
          <span class="legend-item"><span class="legend-swatch is-none"></span>Plush cushion (not started)</span>
        </div>
      </div>

      ${
        subjects.length === 0
          ? `<section class="panel" style="text-align:center;padding:2rem 1rem">
               <p class="muted" style="margin:0 0 0.85rem">This neighbourhood has no districts yet! Add your subjects and units in Manage to start building.</p>
               <button type="button" class="btn btn-primary" id="city-go-manage">Open Manage</button>
             </section>`
          : `<div class="districts-grid">
               ${subjects
                 .map((sub) => {
                   const units = state.units
                     .filter((u) => u.subjectId === sub.id)
                     .sort((a, b) => (a.order || 0) - (b.order || 0));
                   const subDone = units.filter((u) => u.status === 'done').length;
                   const examMeta = sub.examDate ? `Exam: ${formatLocalDate(sub.examDate)}` : 'No exam date';
                   return `
                     <article class="district-card">
                       <div class="district-banner" data-colour="${escapeHtml(sub.colour)}">
                         <div>
                           <h3 class="district-name">${escapeHtml(sub.name)}</h3>
                           <div class="district-sub">${subDone}/${units.length} houses built · ${escapeHtml(examMeta)}</div>
                         </div>
                         <button type="button" class="btn btn-sm" data-district-log="${escapeHtml(sub.id)}">+ Log</button>
                       </div>
                       <div class="district-meadow">
                         ${
                           units.length === 0
                             ? `<div class="district-empty">
                                  ${renderTinyTreeSprite()}
                                  <span>No units yet in this district.</span>
                                  <button type="button" class="btn btn-sm" data-go-manage-empty>Add units in Manage</button>
                                </div>`
                             : `<div class="plots-grid">
                                  ${units
                                    .map(
                                      (u) => `
                                        <button
                                          type="button"
                                          class="plot-tile ${u.status === 'done' ? 'is-done' : ''}"
                                          data-plot-unit="${escapeHtml(u.id)}"
                                          aria-label="${escapeHtml(u.title)} — ${escapeHtml(STATUS_LABELS[u.status])}"
                                        >
                                          ${renderUnitSprite(u.status, sub.colour)}
                                          <span class="plot-label">${escapeHtml(u.title)}</span>
                                          <span class="badge badge-${escapeHtml(u.status)}">${escapeHtml(STATUS_LABELS[u.status])}</span>
                                        </button>
                                      `
                                    )
                                    .join('')}
                                </div>`
                         }
                       </div>
                     </article>
                   `;
                 })
                 .join('')}
             </div>`
      }
    </div>
  `;

  root.querySelector('#city-go-manage')?.addEventListener('click', () => onSwitchTab('manage'));
  root.querySelectorAll('[data-go-manage-empty]').forEach((btn) =>
    btn.addEventListener('click', () => onSwitchTab('manage'))
  );

  root.querySelectorAll('[data-district-log]').forEach((btn) => {
    btn.addEventListener('click', () => openQuickLogModal({ subjectId: btn.dataset.districtLog }));
  });

  root.querySelectorAll('[data-plot-unit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const unit = state.units.find((u) => u.id === btn.dataset.plotUnit);
      if (!unit) return;
      const subject = state.subjects.find((s) => s.id === unit.subjectId);
      if (!subject) return;
      openUnitDetailDialog({ unit, subject });
    });
  });
}
