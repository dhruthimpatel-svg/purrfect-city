/**
 * 3D City view wrapper linked live to `store.js`:
 * - Exterior: Town Square, realistic Fish Fountain, 4 shops, walking cats,
 *   ONE cat-ear house + unique cat per subject, "+ Add house", Edit/Delete house!
 * - Interior: Click any house to swing its door open & step inside to 5 distinct
 *   chapter items (never hides or deletes extra units if a subject has >5!).
 */

import { STATUS_LABELS } from '../schema.js';
import {
  addRelaxBook,
  deleteRelaxBook,
  getActiveSemester,
  getPendingTaskCount,
  getRelaxBooks,
  getState,
  updateRelaxBook,
} from '../store.js';
import { escapeHtml, openDialog, showSaveStatus, showToast } from '../ui.js';
import { openQuickLogModal } from '../views/logModal.js';
import { openSubjectNotebookModal } from '../views/notebookModal.js';
import { openPostOfficeModal, spawnStarBurst } from '../views/postOfficeModal.js';
import { openSubtopicsModal } from '../views/subtopicsModal.js';
import { BAKERY_OPTIONS, createBakeryEngine } from './bakeryEngine.js';
import { BOOK_COVER_THEMES, BOOK_STATUSES, BOOK_STATUS_BADGE_COLORS, BOOK_STATUS_LABELS } from './bookData.js';
import { createBookCoverCanvas, createBookstoreEngine } from './bookstoreEngine.js';
import { createPoolEngine } from './poolEngine.js';
import { CAFE_OPTIONS, createCafeEngine } from './cafeEngine.js';
import { YARN_COLOURS, createYarnEngine } from './yarnEngine.js';
import { getRoomTheme } from './roomThemes.js';
import { buildSubjectVisualMap } from './catRoster.js';
import { createCityEngine, loadCity3DPrefs, saveCity3DPrefs } from './cityEngine.js';
import { openAddHouseModal, openEditHouseModal } from './houseModal.js';
import { createInteriorEngine } from './interiorEngine.js';
import { setRainAudioMuted, setRainAudioPlaying } from './rainAudio.js';
import { createShopInteriorEngine, getShopTheme } from './shopInteriorEngine.js';

let activeEngine = null;
let activeInterior = null;
let activeShopInterior = null;
let activeCleanup = null;
let lastSemesterId = null;
let currentMode = 'exterior'; // 'exterior' | 'interior' | 'shop'
let currentInteriorSubjectId = null;
let currentShopKey = null;
let currentShopTitle = null;

export function unmountCity3DView() {
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }
  if (activeEngine) {
    activeEngine.dispose();
    activeEngine = null;
  }
  if (activeInterior) {
    activeInterior.dispose();
    activeInterior = null;
  }
  if (activeShopInterior) {
    activeShopInterior.dispose();
    activeShopInterior = null;
  }
}

export function renderCity3DView(root, { onSwitchTab, preserveCamera = false }) {
  const state = getState();
  const activeSemester = getActiveSemester();
  const sameSem = lastSemesterId === (activeSemester?.id || null);

  if (!sameSem) {
    currentMode = 'exterior';
    currentInteriorSubjectId = null;
  }

  const savedCamera =
    preserveCamera && currentMode === 'exterior' && activeEngine && sameSem
      ? activeEngine.getCameraState()
      : null;

  unmountCity3DView();
  lastSemesterId = activeSemester?.id || null;

  const prefs = loadCity3DPrefs();
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion =
    typeof prefs.reducedMotion === 'boolean' ? prefs.reducedMotion : motionQuery.matches;

  const subjects = activeSemester
    ? state.subjects.filter((s) => s.semesterId === activeSemester.id)
    : [];
  const subIds = new Set(subjects.map((s) => s.id));
  const units = state.units.filter((u) => subIds.has(u.subjectId));
  const doneCount = units.filter((u) => u.status === 'done').length;
  const visualMap = buildSubjectVisualMap(subjects);

  // --- SHOP INTERIOR MODE (Cat Café, Fish Bakery, Yarn Store, Bookshop) ---
  if (currentMode === 'shop' && currentShopKey === 'bakery') {
    const prefsBakeryKey = 'purrfectCity:bakery';
    const prefsBakeryDraftKey = 'purrfectCity:bakeryDraft';
    const loadShelf = () => {
      try {
        const raw = localStorage.getItem(prefsBakeryKey);
        return raw ? JSON.parse(raw) : [];
      } catch {
        return [];
      }
    };
    const saveShelf = (list) => {
      try {
        localStorage.setItem(prefsBakeryKey, JSON.stringify(list.slice(-6)));
        showSaveStatus(true);
      } catch {
        showSaveStatus(false, '⚠ Could not save cupcake shelf! Storage may be full or blocked.');
      }
    };
    const loadDraft = () => {
      const def = { liner: 'blush', frosting: 'strawberry', sprinkles: 'rainbow', topper: 'catears' };
      try {
        const raw = localStorage.getItem(prefsBakeryDraftKey);
        return raw ? { ...def, ...JSON.parse(raw) } : def;
      } catch {
        return def;
      }
    };
    const saveDraft = (draft) => {
      try {
        localStorage.setItem(prefsBakeryDraftKey, JSON.stringify(draft));
        showSaveStatus(true);
      } catch {
        showSaveStatus(false, '⚠ Could not save cupcake design! Storage may be full or blocked.');
      }
    };

    const shelf = loadShelf();
    const currentCupcake = loadDraft();

    root.innerHTML = `
      <section class="city3d-stage" aria-label="Fish Bakery Cupcake Decorator">
        <div class="city3d-canvas-host" id="c3d-host"></div>

        <div class="c3d-top">
          <div class="c3d-actions">
            <button type="button" class="c3d-btn c3d-back-btn" id="c3d-back-btn">← Back to city</button>
            <div class="c3d-pill">
              <h2 class="c3d-title">Fish Bakery · Cupcake Studio</h2>
              <p class="c3d-sub">No scores, no timers — decorate at your own cosy pace!</p>
            </div>
          </div>
        </div>

        <aside class="relax-panel" aria-label="Cupcake decorating palette">
          <div>
            <h3 class="relax-section-title">Liner</h3>
            <div class="relax-swatches">
              ${BAKERY_OPTIONS.liners
                .map(
                  (o) =>
                    `<button type="button" class="relax-swatch ${o.id === currentCupcake.liner ? 'is-selected' : ''}" data-bk-liner="${o.id}" title="${o.label}" aria-label="Liner ${o.label}" style="background:#${o.hex.toString(16).padStart(6, '0')}"></button>`
                )
                .join('')}
            </div>
          </div>

          <div>
            <h3 class="relax-section-title">Frosting</h3>
            <div class="relax-swatches">
              ${BAKERY_OPTIONS.frostings
                .map(
                  (o) =>
                    `<button type="button" class="relax-swatch ${o.id === currentCupcake.frosting ? 'is-selected' : ''}" data-bk-frost="${o.id}" title="${o.label}" aria-label="Frosting ${o.label}" style="background:#${o.hex.toString(16).padStart(6, '0')}"></button>`
                )
                .join('')}
            </div>
          </div>

          <div>
            <h3 class="relax-section-title">Sprinkles</h3>
            <div class="relax-chips">
              ${BAKERY_OPTIONS.sprinkles
                .map(
                  (o) =>
                    `<button type="button" class="relax-chip ${o.id === currentCupcake.sprinkles ? 'is-selected' : ''}" data-bk-sprink="${o.id}">${o.label}</button>`
                )
                .join('')}
            </div>
          </div>

          <div>
            <h3 class="relax-section-title">Topper</h3>
            <div class="relax-chips">
              ${BAKERY_OPTIONS.toppers
                .map(
                  (o) =>
                    `<button type="button" class="relax-chip ${o.id === currentCupcake.topper ? 'is-selected' : ''}" data-bk-top="${o.id}">${o.label}</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="relax-actions">
            <p class="relax-shelf-note" id="bk-shelf-note">${shelf.length} cupcake${shelf.length === 1 ? '' : 's'} on the shelf (max 6 displayed)</p>
            <button type="button" class="c3d-btn c3d-btn-primary" id="bk-save-btn">Save to shelf 🧁</button>
            <button type="button" class="c3d-btn" id="bk-clear-btn">Clear shelf</button>
          </div>
        </aside>
      </section>
    `;

    const bakeryEng = createBakeryEngine({
      hostEl: root.querySelector('#c3d-host'),
      initialConfig: currentCupcake,
      savedShelf: shelf,
      lowDetail: prefs.lowDetail,
      reducedMotion,
    });
    activeShopInterior = bakeryEng;

    const refresh = () => {
      saveDraft(currentCupcake);
      bakeryEng?.setCupcakeConfig(currentCupcake);
    };

    root.querySelectorAll('[data-bk-liner]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentCupcake.liner = btn.dataset.bkLiner;
        root.querySelectorAll('[data-bk-liner]').forEach((b) => b.classList.toggle('is-selected', b === btn));
        refresh();
      });
    });
    root.querySelectorAll('[data-bk-frost]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentCupcake.frosting = btn.dataset.bkFrost;
        root.querySelectorAll('[data-bk-frost]').forEach((b) => b.classList.toggle('is-selected', b === btn));
        refresh();
      });
    });
    root.querySelectorAll('[data-bk-sprink]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentCupcake.sprinkles = btn.dataset.bkSprink;
        root.querySelectorAll('[data-bk-sprink]').forEach((b) => b.classList.toggle('is-selected', b === btn));
        refresh();
      });
    });
    root.querySelectorAll('[data-bk-top]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentCupcake.topper = btn.dataset.bkTop;
        root.querySelectorAll('[data-bk-top]').forEach((b) => b.classList.toggle('is-selected', b === btn));
        refresh();
      });
    });

    root.querySelector('#bk-save-btn').addEventListener('click', (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      shelf.push({ ...currentCupcake });
      saveShelf(shelf);
      bakeryEng?.setShelfItems(shelf);
      const count = Math.min(shelf.length, 6);
      root.querySelector('#bk-shelf-note').textContent = `${count} cupcake${count === 1 ? '' : 's'} on the shelf (max 6 displayed)`;
      spawnStarBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      showToast('Cupcake placed on the shelf!');
    });

    root.querySelector('#bk-clear-btn').addEventListener('click', () => {
      shelf.length = 0;
      saveShelf(shelf);
      bakeryEng?.setShelfItems(shelf);
      root.querySelector('#bk-shelf-note').textContent = '0 cupcakes on the shelf (max 6 displayed)';
      showToast('Shelf cleared.');
    });

    root.querySelector('#c3d-back-btn').addEventListener('click', () => {
      currentMode = 'exterior';
      currentShopKey = null;
      currentShopTitle = null;
      renderCity3DView(root, { onSwitchTab });
    });
    return;
  }

  // --- SHOP INTERIOR MODE (K-Drama Bookshop) ---
  if (currentMode === 'shop' && currentShopKey === 'books') {
    let activeFilter = 'all'; // 'all' | 'to_watch' | 'watching' | 'watched'
    let openBookId = null;
    let noteSaveTimer = null;

    const getVisibleBooks = () => {
      const all = getRelaxBooks();
      return activeFilter === 'all' ? all : all.filter((b) => b.status === activeFilter);
    };

    root.innerHTML = `
      <section class="city3d-stage" aria-label="Bookshop K-Drama Shelf">
        <div class="city3d-canvas-host" id="c3d-host"></div>

        <div class="c3d-top">
          <div class="c3d-actions">
            <button type="button" class="c3d-btn c3d-back-btn" id="c3d-back-btn">← Back to city</button>
            <div class="c3d-pill">
              <h2 class="c3d-title">Bookshop · K-Drama Shelf</h2>
              <p class="c3d-sub" id="bk-sub-count">No scores, no timers — click any book to track or jot a note!</p>
            </div>
          </div>

          <div class="c3d-actions bk-filter-bar">
            <button type="button" class="c3d-btn c3d-btn-primary" id="bk-add-btn">+ Add book</button>
            <button type="button" class="c3d-btn is-active" data-bk-filter="all">All</button>
            <button type="button" class="c3d-btn" data-bk-filter="watching">Watching</button>
            <button type="button" class="c3d-btn" data-bk-filter="watched">Watched</button>
            <button type="button" class="c3d-btn" data-bk-filter="to_watch">To watch</button>
          </div>
        </div>

        <div class="bk-empty-note" id="bk-empty-note" hidden>
          No dramas in this filter yet — try another tab or add a new book!
        </div>

        <div class="c3d-bottom">
          <div class="bk-bottom-bar">
            <div class="bk-shelf-chips" id="bk-shelf-chips" role="group" aria-label="Books on shelf"></div>
            <div class="c3d-hint">Click any cover on the shelf · Drag to admire the nook</div>
          </div>
        </div>

        <div class="bk-card-backdrop" id="bk-card-backdrop" role="dialog" aria-modal="true" aria-labelledby="bk-card-title" hidden>
          <article class="bk-card">
            <div class="bk-cover-frame" id="bk-cover-frame"></div>
            <div class="bk-card-body">
              <div class="bk-card-head">
                <h3 class="bk-card-title" id="bk-card-title">Title</h3>
                <button type="button" class="c3d-close" id="bk-card-close" aria-label="Close book card">✕</button>
              </div>

              <div>
                <div class="bk-note-label"><span>Status</span></div>
                <div class="bk-status-group" id="bk-status-group">
                  ${BOOK_STATUSES.map(
                    (st) =>
                      `<button type="button" class="bk-status-btn" data-bk-status="${st}">${BOOK_STATUS_LABELS[st]}</button>`
                  ).join('')}
                </div>
              </div>

              <div>
                <div class="bk-note-label">
                  <label for="bk-note-input">My notes</label>
                  <span id="bk-note-saved" class="tiny-text"></span>
                </div>
                <textarea id="bk-note-input" class="bk-note-input" placeholder="Favourite episode, quote, or why you want to watch it..."></textarea>
              </div>

              <div class="bk-card-foot">
                <button type="button" class="bk-delete-btn" id="bk-delete-btn">Remove book</button>
                <button type="button" class="c3d-btn" id="bk-done-btn">Close</button>
              </div>
            </div>
          </article>
        </div>
      </section>
    `;

    const subCountEl = root.querySelector('#bk-sub-count');
    const emptyNoteEl = root.querySelector('#bk-empty-note');
    const chipsEl = root.querySelector('#bk-shelf-chips');
    const backdropEl = root.querySelector('#bk-card-backdrop');
    const coverFrameEl = root.querySelector('#bk-cover-frame');
    const cardTitleEl = root.querySelector('#bk-card-title');
    const noteInputEl = root.querySelector('#bk-note-input');
    const noteSavedEl = root.querySelector('#bk-note-saved');
    const statusBtns = root.querySelectorAll('[data-bk-status]');
    const filterBtns = root.querySelectorAll('[data-bk-filter]');
    const deleteBtn = root.querySelector('#bk-delete-btn');

    let bookEng = null;

    function syncShelfUI() {
      const all = getRelaxBooks();
      const visible = getVisibleBooks();
      const watchedCount = all.filter((b) => b.status === 'watched').length;
      const watchingCount = all.filter((b) => b.status === 'watching').length;
      subCountEl.textContent = `${all.length} book${all.length === 1 ? '' : 's'} · ${watchedCount} watched · ${watchingCount} watching`;
      emptyNoteEl.hidden = visible.length > 0;

      chipsEl.innerHTML = visible
        .map((b) => {
          const bc = BOOK_STATUS_BADGE_COLORS[b.status] || BOOK_STATUS_BADGE_COLORS.to_watch;
          return `<button type="button" class="bk-book-chip" data-open-book="${escapeHtml(b.id)}">
            <span class="bk-dot" style="background:${bc.border}"></span>
            <span>${escapeHtml(b.title)}</span>
          </button>`;
        })
        .join('');

      chipsEl.querySelectorAll('[data-open-book]').forEach((btn) => {
        btn.addEventListener('click', () => openBookCard(btn.dataset.openBook));
      });

      bookEng?.setBooks(visible);
    }

    function refreshOpenCard(book) {
      coverFrameEl.innerHTML = '';
      coverFrameEl.appendChild(createBookCoverCanvas(book));
      cardTitleEl.textContent = book.title;
      noteInputEl.value = book.note || '';
      noteSavedEl.textContent = '';
      statusBtns.forEach((btn) => {
        const active = btn.dataset.bkStatus === book.status;
        btn.classList.toggle('is-selected', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    function openBookCard(bookId) {
      const book = getRelaxBooks().find((b) => b.id === bookId);
      if (!book) return;
      openBookId = book.id;
      deleteBtn.dataset.confirm = '';
      deleteBtn.textContent = 'Remove book';
      refreshOpenCard(book);
      backdropEl.hidden = false;
      noteInputEl.focus({ preventScroll: true });
    }

    function closeBookCard() {
      if (noteSaveTimer && openBookId) {
        clearTimeout(noteSaveTimer);
        noteSaveTimer = null;
        try {
          updateRelaxBook(openBookId, { note: noteInputEl.value }, { silent: true });
        } catch {
          // ignore if deleted
        }
      }
      openBookId = null;
      backdropEl.hidden = true;
    }

    bookEng = createBookstoreEngine({
      hostEl: root.querySelector('#c3d-host'),
      books: getVisibleBooks(),
      lowDetail: prefs.lowDetail,
      reducedMotion,
      onSelectBook: openBookCard,
    });
    activeShopInterior = bookEng;
    syncShelfUI();

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.bkFilter;
        filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        syncShelfUI();
      });
    });

    statusBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (!openBookId) return;
        const nextStatus = btn.dataset.bkStatus;
        const updated = updateRelaxBook(openBookId, { status: nextStatus });
        refreshOpenCard(updated);
        syncShelfUI();
        if (nextStatus === 'watched') {
          const rect = e.currentTarget.getBoundingClientRect();
          spawnStarBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
          showToast(`Marked "${updated.title}" as watched!`);
        } else {
          showToast(`Updated to ${BOOK_STATUS_LABELS[nextStatus]}.`);
        }
      });
    });

    noteInputEl.addEventListener('input', () => {
      if (!openBookId) return;
      noteSavedEl.textContent = 'Saving...';
      if (noteSaveTimer) clearTimeout(noteSaveTimer);
      const targetId = openBookId;
      noteSaveTimer = setTimeout(() => {
        noteSaveTimer = null;
        try {
          updateRelaxBook(targetId, { note: noteInputEl.value }, { silent: true });
          noteSavedEl.textContent = 'Saved ✓';
        } catch {
          noteSavedEl.textContent = '';
        }
      }, 280);
    });

    deleteBtn.addEventListener('click', () => {
      if (!openBookId) return;
      if (deleteBtn.dataset.confirm !== 'yes') {
        deleteBtn.dataset.confirm = 'yes';
        deleteBtn.textContent = 'Click again to confirm';
        return;
      }
      const book = getRelaxBooks().find((b) => b.id === openBookId);
      deleteRelaxBook(openBookId);
      closeBookCard();
      syncShelfUI();
      showToast(book ? `Removed "${book.title}".` : 'Book removed.');
    });

    root.querySelector('#bk-card-close').addEventListener('click', closeBookCard);
    root.querySelector('#bk-done-btn').addEventListener('click', closeBookCard);
    backdropEl.addEventListener('click', (e) => {
      if (e.target === backdropEl) closeBookCard();
    });

    const onBookEsc = (e) => {
      const dialogOpen = !document.getElementById('dialog-modal')?.hidden;
      if (e.key === 'Escape' && !dialogOpen && !backdropEl.hidden) {
        e.stopPropagation();
        closeBookCard();
      }
    };
    document.addEventListener('keydown', onBookEsc);
    activeCleanup = () => {
      if (noteSaveTimer) clearTimeout(noteSaveTimer);
      document.removeEventListener('keydown', onBookEsc);
    };

    root.querySelector('#bk-add-btn').addEventListener('click', () => {
      openDialog({
        title: 'Add a Book / K-Drama',
        bodyHtml: `
          <form id="bk-add-form" class="form-stack">
            <div id="bk-add-error" class="notice-error" hidden></div>
            <div class="field">
              <label for="bk-add-title">Title</label>
              <input id="bk-add-title" class="input" type="text" placeholder="e.g. Reply 1988" maxlength="60" required />
            </div>
            <div class="field">
              <label for="bk-add-status">Status</label>
              <select id="bk-add-status" class="select">
                <option value="to_watch">To watch</option>
                <option value="watching">Watching</option>
                <option value="watched">Watched</option>
              </select>
            </div>
            <div class="field">
              <label>Cover colour theme</label>
              <div class="bk-theme-grid" id="bk-add-themes">
                ${BOOK_COVER_THEMES.map(
                  (t, i) =>
                    `<button type="button" class="relax-swatch ${i === 8 ? 'is-selected' : ''}" data-bk-theme="${t.id}" title="${t.label}" aria-label="${t.label}" style="background:${t.bg}"></button>`
                ).join('')}
              </div>
            </div>
            <div class="field">
              <label for="bk-add-note">Note (optional)</label>
              <textarea id="bk-add-note" class="bk-note-input" style="min-height:70px" placeholder="Cosy memories or recommendations..."></textarea>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn" data-close-modal="dialog-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">Add to shelf</button>
            </div>
          </form>
        `,
        onMount(bodyEl, close) {
          let chosenTheme = 'sage';
          const themeBtns = bodyEl.querySelectorAll('[data-bk-theme]');
          themeBtns.forEach((tb) => {
            tb.addEventListener('click', () => {
              chosenTheme = tb.dataset.bkTheme;
              themeBtns.forEach((b) => b.classList.toggle('is-selected', b === tb));
            });
          });
          bodyEl.querySelector('#bk-add-form').addEventListener('submit', (ev) => {
            ev.preventDefault();
            try {
              const title = bodyEl.querySelector('#bk-add-title').value;
              const status = bodyEl.querySelector('#bk-add-status').value;
              const note = bodyEl.querySelector('#bk-add-note').value;
              addRelaxBook({ title, status, note, coverTheme: chosenTheme });
              close();
              syncShelfUI();
              showToast('Added to your bookshelf!');
            } catch (err) {
              const errEl = bodyEl.querySelector('#bk-add-error');
              errEl.textContent = err.message;
              errEl.hidden = false;
            }
          });
        },
      });
    });

    root.querySelector('#c3d-back-btn').addEventListener('click', () => {
      closeBookCard();
      document.removeEventListener('keydown', onBookEsc);
      currentMode = 'exterior';
      currentShopKey = null;
      currentShopTitle = null;
      renderCity3DView(root, { onSwitchTab });
    });
    return;
  }

  // --- SHOP INTERIOR MODE (Sunlit Garden Pool) ---
  if (currentMode === 'shop' && currentShopKey === 'pool') {
    let floatieOn = Boolean(loadCity3DPrefs().poolFloatie);
    const poolMutedInit = Boolean(loadCity3DPrefs().rainMuted);

    root.innerHTML = `
      <section class="city3d-stage" aria-label="Sunlit Garden Cat Pool">
        <div class="city3d-canvas-host" id="c3d-host"></div>

        <div class="c3d-top">
          <div class="c3d-actions">
            <button type="button" class="c3d-btn c3d-back-btn" id="c3d-back-btn">← Back to city</button>
            <div class="c3d-pill">
              <h2 class="c3d-title">Garden Pool · Relax & Swim</h2>
              <p class="c3d-sub">No scores, no timers — splash & float at your own pace!</p>
            </div>
          </div>

          <div class="c3d-actions">
            <button type="button" class="c3d-btn c3d-btn-primary" id="pool-splash-btn">Splash! (Space)</button>
            <button type="button" class="c3d-btn" id="pool-toys-btn">Toss toys</button>
            <button type="button" class="c3d-btn ${floatieOn ? 'is-active' : ''}" id="pool-floatie-btn" aria-pressed="${String(floatieOn)}">Floatie: ${floatieOn ? 'On' : 'Off'}</button>
            <button type="button" class="c3d-btn ${poolMutedInit ? 'is-active' : ''}" id="pool-mute-btn" aria-pressed="${String(poolMutedInit)}">
              ${poolMutedInit ? 'Sound: Muted' : 'Sound: On'}
            </button>
            <button type="button" class="c3d-btn ${reducedMotion ? 'is-active' : ''}" id="pool-motion-btn" aria-pressed="${String(reducedMotion)}">
              Motion: ${reducedMotion ? 'Off' : 'On'}
            </button>
          </div>
        </div>

        <div class="c3d-bottom">
          <div class="c3d-hint">WASD / Arrows or tap the water to swim · Click any floating toy to nudge it · Press Space to splash</div>
        </div>
      </section>
    `;

    const poolEng = createPoolEngine({
      hostEl: root.querySelector('#c3d-host'),
      lowDetail: prefs.lowDetail,
      reducedMotion,
      muted: poolMutedInit,
      floatieOn,
    });
    activeShopInterior = poolEng;

    root.querySelector('#pool-splash-btn').addEventListener('click', () => poolEng?.splash());
    root.querySelector('#pool-toys-btn').addEventListener('click', () => poolEng?.scatterToys());

    const floatieBtn = root.querySelector('#pool-floatie-btn');
    floatieBtn.addEventListener('click', () => {
      floatieOn = !floatieOn;
      saveCity3DPrefs({ poolFloatie: floatieOn });
      poolEng?.setFloatieVisible(floatieOn);
      floatieBtn.textContent = `Floatie: ${floatieOn ? 'On' : 'Off'}`;
      floatieBtn.setAttribute('aria-pressed', String(floatieOn));
      floatieBtn.classList.toggle('is-active', floatieOn);
    });

    const pMuteBtn = root.querySelector('#pool-mute-btn');
    pMuteBtn.addEventListener('click', () => {
      const next = !loadCity3DPrefs().rainMuted;
      saveCity3DPrefs({ rainMuted: next });
      setRainAudioMuted(next);
      poolEng?.setMuted(next);
      pMuteBtn.textContent = next ? 'Sound: Muted' : 'Sound: On';
      pMuteBtn.setAttribute('aria-pressed', String(next));
      pMuteBtn.classList.toggle('is-active', next);
    });

    const pMotionBtn = root.querySelector('#pool-motion-btn');
    pMotionBtn.addEventListener('click', () => {
      reducedMotion = !reducedMotion;
      saveCity3DPrefs({ reducedMotion });
      poolEng?.setReducedMotion(reducedMotion);
      pMotionBtn.textContent = `Motion: ${reducedMotion ? 'Off' : 'On'}`;
      pMotionBtn.setAttribute('aria-pressed', String(reducedMotion));
      pMotionBtn.classList.toggle('is-active', reducedMotion);
    });

    root.querySelector('#c3d-back-btn').addEventListener('click', () => {
      currentMode = 'exterior';
      currentShopKey = null;
      currentShopTitle = null;
      renderCity3DView(root, { onSwitchTab });
    });
    return;
  }

  // --- SHOP INTERIOR MODE (Cat Café: brew latte art & pet purring cat) ---
  if (currentMode === 'shop' && currentShopKey === 'cafe') {
    const cafeKey = 'purrfectCity:cafe';
    const loadCafe = () => {
      const def = { drink: 'matcha', mug: 'cream', art: 'paw' };
      try {
        const raw = localStorage.getItem(cafeKey);
        return raw ? { ...def, ...JSON.parse(raw) } : def;
      } catch {
        return def;
      }
    };
    const saveCafe = (cfg) => {
      try {
        localStorage.setItem(cafeKey, JSON.stringify(cfg));
        showSaveStatus(true);
      } catch {
        showSaveStatus(false, '⚠ Could not save café drink! Storage may be full or blocked.');
      }
    };
    const cafeState = loadCafe();
    const cafeMutedInit = Boolean(loadCity3DPrefs().rainMuted);

    root.innerHTML = `
      <section class="city3d-stage" aria-label="Cat Café Cozy Latte Studio">
        <div class="city3d-canvas-host" id="c3d-host"></div>

        <div class="c3d-top">
          <div class="c3d-actions">
            <button type="button" class="c3d-btn c3d-back-btn" id="c3d-back-btn">← Back to city</button>
            <div class="c3d-pill">
              <h2 class="c3d-title">Cat Café · Latte & Purrs</h2>
              <p class="c3d-sub">No scores, no timers — brew a warm mug & pet the sleepy cat!</p>
            </div>
          </div>

          <div class="c3d-actions">
            <button type="button" class="c3d-btn ${cafeMutedInit ? 'is-active' : ''}" id="cafe-mute-btn" aria-pressed="${String(cafeMutedInit)}">
              ${cafeMutedInit ? 'Sound: Muted' : 'Sound: On'}
            </button>
            <button type="button" class="c3d-btn ${reducedMotion ? 'is-active' : ''}" id="cafe-motion-btn" aria-pressed="${String(reducedMotion)}">
              Motion: ${reducedMotion ? 'Off' : 'On'}
            </button>
          </div>
        </div>

        <aside class="relax-panel" aria-label="Cat Café drink menu">
          <div>
            <h3 class="relax-section-title">Drink</h3>
            <div class="relax-chips">
              ${CAFE_OPTIONS.drinks
                .map(
                  (d) =>
                    `<button type="button" class="relax-chip ${d.id === cafeState.drink ? 'is-selected' : ''}" data-cafe-drink="${d.id}">${d.label}</button>`
                )
                .join('')}
            </div>
          </div>

          <div>
            <h3 class="relax-section-title">Mug Colour</h3>
            <div class="relax-swatches">
              ${CAFE_OPTIONS.mugs
                .map(
                  (m) =>
                    `<button type="button" class="relax-swatch ${m.id === cafeState.mug ? 'is-selected' : ''}" data-cafe-mug="${m.id}" title="${m.label}" aria-label="Mug ${m.label}" style="background:#${m.hex.toString(16).padStart(6, '0')}"></button>`
                )
                .join('')}
            </div>
          </div>

          <div>
            <h3 class="relax-section-title">Foam Art</h3>
            <div class="relax-chips">
              ${CAFE_OPTIONS.art
                .map(
                  (a) =>
                    `<button type="button" class="relax-chip ${a.id === cafeState.art ? 'is-selected' : ''}" data-cafe-art="${a.id}">${a.label}</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="relax-actions">
            <button type="button" class="c3d-btn c3d-btn-primary" id="cafe-pet-btn">Pet sleepy cat 💛</button>
            <button type="button" class="c3d-btn" id="cafe-brew-btn">Brew fresh cup ☕</button>
            <p class="relax-shelf-note">Tip: You can also click the sleepy cat on the cushion!</p>
          </div>
        </aside>
      </section>
    `;

    const cafeEng = createCafeEngine({
      hostEl: root.querySelector('#c3d-host'),
      initialDrink: cafeState,
      lowDetail: prefs.lowDetail,
      reducedMotion,
      muted: cafeMutedInit,
      onPetCat: () => {
        showToast('Purrrr... the café cat looks very cosy.');
      },
    });
    activeShopInterior = cafeEng;

    root.querySelectorAll('[data-cafe-drink]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cafeState.drink = btn.dataset.cafeDrink;
        saveCafe(cafeState);
        root.querySelectorAll('[data-cafe-drink]').forEach((b) => b.classList.toggle('is-selected', b === btn));
        cafeEng?.updateDrink(cafeState, { playSound: true });
      });
    });
    root.querySelectorAll('[data-cafe-mug]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cafeState.mug = btn.dataset.cafeMug;
        saveCafe(cafeState);
        root.querySelectorAll('[data-cafe-mug]').forEach((b) => b.classList.toggle('is-selected', b === btn));
        cafeEng?.updateDrink(cafeState);
      });
    });
    root.querySelectorAll('[data-cafe-art]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cafeState.art = btn.dataset.cafeArt;
        saveCafe(cafeState);
        root.querySelectorAll('[data-cafe-art]').forEach((b) => b.classList.toggle('is-selected', b === btn));
        cafeEng?.updateDrink(cafeState, { playSound: true });
      });
    });

    root.querySelector('#cafe-pet-btn').addEventListener('click', (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      cafeEng?.petCat();
      spawnStarBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
    });
    root.querySelector('#cafe-brew-btn').addEventListener('click', () => {
      cafeEng?.updateDrink(cafeState, { playSound: true });
      showToast('Fresh warm cup poured!');
    });

    const cMuteBtn = root.querySelector('#cafe-mute-btn');
    cMuteBtn.addEventListener('click', () => {
      const cur = loadCity3DPrefs();
      const next = !cur.rainMuted;
      saveCity3DPrefs({ ...cur, rainMuted: next });
      setRainAudioMuted(next);
      cafeEng?.setMuted(next);
      cMuteBtn.textContent = next ? 'Sound: Muted' : 'Sound: On';
      cMuteBtn.setAttribute('aria-pressed', String(next));
      cMuteBtn.classList.toggle('is-active', next);
    });
    const cMotionBtn = root.querySelector('#cafe-motion-btn');
    cMotionBtn.addEventListener('click', () => {
      reducedMotion = !reducedMotion;
      saveCity3DPrefs({ reducedMotion });
      cafeEng?.setReducedMotion(reducedMotion);
      cMotionBtn.textContent = `Motion: ${reducedMotion ? 'Off' : 'On'}`;
      cMotionBtn.setAttribute('aria-pressed', String(reducedMotion));
      cMotionBtn.classList.toggle('is-active', reducedMotion);
    });
    root.querySelector('#c3d-back-btn').addEventListener('click', () => {
      currentMode = 'exterior';
      currentShopKey = null;
      currentShopTitle = null;
      renderCity3DView(root, { onSwitchTab });
    });
    return;
  }

  // --- SHOP INTERIOR MODE (Yarn Store: knit a cozy pastel scarf) ---
  if (currentMode === 'shop' && currentShopKey === 'yarn') {
    const scarfKey = 'purrfectCity:scarf';
    const loadScarf = () => {
      try {
        const raw = localStorage.getItem(scarfKey);
        return raw ? JSON.parse(raw) : ['blush', 'cream', 'butter', 'mint'];
      } catch {
        return ['blush', 'cream', 'butter', 'mint'];
      }
    };
    const saveScarf = (list) => {
      try {
        localStorage.setItem(scarfKey, JSON.stringify(list.slice(-14)));
        showSaveStatus(true);
      } catch {
        showSaveStatus(false, '⚠ Could not save scarf! Storage may be full or blocked.');
      }
    };
    const rows = loadScarf();
    let chosenColour = 'lavender';

    root.innerHTML = `
      <section class="city3d-stage" aria-label="Yarn Store Cozy Scarf Studio">
        <div class="city3d-canvas-host" id="c3d-host"></div>

        <div class="c3d-top">
          <div class="c3d-actions">
            <button type="button" class="c3d-btn c3d-back-btn" id="c3d-back-btn">← Back to city</button>
            <div class="c3d-pill">
              <h2 class="c3d-title">Yarn Store · Knit & Unwind</h2>
              <p class="c3d-sub">No scores, no timers — knit soft pastel rows at your own pace!</p>
            </div>
          </div>

          <div class="c3d-actions">
            <button type="button" class="c3d-btn ${reducedMotion ? 'is-active' : ''}" id="yarn-motion-btn" aria-pressed="${String(reducedMotion)}">
              Motion: ${reducedMotion ? 'Off' : 'On'}
            </button>
          </div>
        </div>

        <aside class="relax-panel" aria-label="Yarn colours and knitting controls">
          <div>
            <h3 class="relax-section-title">Yarn Colour</h3>
            <div class="relax-swatches">
              ${YARN_COLOURS.map(
                (y) =>
                  `<button type="button" class="relax-swatch ${y.id === chosenColour ? 'is-selected' : ''}" data-yarn-col="${y.id}" title="${y.label}" aria-label="Yarn ${y.label}" style="background:${y.str}"></button>`
              ).join('')}
            </div>
            <p class="relax-shelf-note" style="margin-top:6px">Tip: Click any yarn ball on the back shelf too!</p>
          </div>

          <div class="relax-actions">
            <p class="relax-shelf-note" id="yarn-row-note">${rows.length} knitted row${rows.length === 1 ? '' : 's'} (max 14 shown)</p>
            <button type="button" class="c3d-btn c3d-btn-primary" id="yarn-knit-btn">Knit a row 🧶</button>
            <button type="button" class="c3d-btn" id="yarn-undo-btn">Undo last row</button>
            <button type="button" class="c3d-btn" id="yarn-clear-btn">Start new scarf</button>
          </div>
        </aside>
      </section>
    `;

    const selectColour = (id) => {
      chosenColour = id;
      root.querySelectorAll('[data-yarn-col]').forEach((b) =>
        b.classList.toggle('is-selected', b.dataset.yarnCol === id)
      );
    };

    const yarnEng = createYarnEngine({
      hostEl: root.querySelector('#c3d-host'),
      initialRows: rows,
      lowDetail: prefs.lowDetail,
      reducedMotion,
      onPickYarn: (id) => {
        selectColour(id);
        const meta = YARN_COLOURS.find((c) => c.id === id);
        if (meta) showToast(`Picked ${meta.label} yarn!`);
      },
    });
    activeShopInterior = yarnEng;

    const syncScarfNote = () => {
      const c = Math.min(rows.length, 14);
      root.querySelector('#yarn-row-note').textContent = `${c} knitted row${c === 1 ? '' : 's'} (max 14 shown)`;
    };

    root.querySelectorAll('[data-yarn-col]').forEach((btn) => {
      btn.addEventListener('click', () => selectColour(btn.dataset.yarnCol));
    });

    root.querySelector('#yarn-knit-btn').addEventListener('click', () => {
      if (rows.length >= 14) {
        rows.shift();
      }
      rows.push(chosenColour);
      saveScarf(rows);
      yarnEng?.setRows(rows);
      syncScarfNote();
    });

    root.querySelector('#yarn-undo-btn').addEventListener('click', () => {
      if (rows.length === 0) return;
      rows.pop();
      saveScarf(rows);
      yarnEng?.setRows(rows);
      syncScarfNote();
    });

    root.querySelector('#yarn-clear-btn').addEventListener('click', () => {
      rows.length = 0;
      saveScarf(rows);
      yarnEng?.setRows(rows);
      syncScarfNote();
      showToast('Started a fresh scarf!');
    });

    const yMotionBtn = root.querySelector('#yarn-motion-btn');
    yMotionBtn.addEventListener('click', () => {
      reducedMotion = !reducedMotion;
      saveCity3DPrefs({ reducedMotion });
      yarnEng?.setReducedMotion(reducedMotion);
      yMotionBtn.textContent = `Motion: ${reducedMotion ? 'Off' : 'On'}`;
      yMotionBtn.setAttribute('aria-pressed', String(reducedMotion));
      yMotionBtn.classList.toggle('is-active', reducedMotion);
    });

    root.querySelector('#c3d-back-btn').addEventListener('click', () => {
      currentMode = 'exterior';
      currentShopKey = null;
      currentShopTitle = null;
      renderCity3DView(root, { onSwitchTab });
    });
    return;
  }

  // --- SHOP INTERIOR MODE (Fallback placeholder for any unknown shop) ---
  if (currentMode === 'shop' && currentShopKey) {
    const theme = getShopTheme(currentShopKey);
    root.innerHTML = `
      <section class="city3d-stage" aria-label="${escapeHtml(currentShopTitle || theme.name)} interior">
        <div class="city3d-canvas-host" id="c3d-host"></div>

        <div class="c3d-top">
          <div class="c3d-actions">
            <button type="button" class="c3d-btn c3d-back-btn" id="c3d-back-btn">← Back to city</button>
            <div class="c3d-pill">
              <h2 class="c3d-title">${escapeHtml(currentShopTitle || theme.name)} · Inside</h2>
              <p class="c3d-sub">${escapeHtml(theme.note)}</p>
            </div>
          </div>

          <div class="c3d-actions">
            <button type="button" class="c3d-btn ${prefs.rainOn ? 'is-active' : ''}" id="c3d-rain-btn" aria-pressed="${String(prefs.rainOn)}">
              Rain: ${prefs.rainOn ? 'On' : 'Off'}
            </button>
            <button type="button" class="c3d-btn ${prefs.rainMuted ? 'is-active' : ''}" id="c3d-mute-btn" aria-pressed="${String(prefs.rainMuted)}">
              ${prefs.rainMuted ? 'Sound: Muted' : 'Sound: On'}
            </button>
            <button type="button" class="c3d-btn ${reducedMotion ? 'is-active' : ''}" id="c3d-motion-btn" aria-pressed="${String(reducedMotion)}">
              Motion: ${reducedMotion ? 'Off' : 'On'}
            </button>
          </div>
        </div>

        <div class="c3d-bottom">
          <div class="c3d-hint">Drag to look around inside ${escapeHtml(theme.name)} · No scores, no timers — just relax!</div>
        </div>
      </section>
    `;

    const shopEng = createShopInteriorEngine({
      hostEl: root.querySelector('#c3d-host'),
      shopKey: currentShopKey,
      lowDetail: prefs.lowDetail,
      reducedMotion,
    });
    activeShopInterior = shopEng;

    root.querySelector('#c3d-back-btn').addEventListener('click', () => {
      currentMode = 'exterior';
      currentShopKey = null;
      currentShopTitle = null;
      renderCity3DView(root, { onSwitchTab });
    });

    const sRainBtn = root.querySelector('#c3d-rain-btn');
    sRainBtn.addEventListener('click', () => {
      const next = !loadCity3DPrefs().rainOn;
      saveCity3DPrefs({ ...loadCity3DPrefs(), rainOn: next });
      setRainAudioPlaying(next);
      sRainBtn.textContent = `Rain: ${next ? 'On' : 'Off'}`;
      sRainBtn.classList.toggle('is-active', next);
    });
    const sMuteBtn = root.querySelector('#c3d-mute-btn');
    sMuteBtn.addEventListener('click', () => {
      const next = !loadCity3DPrefs().rainMuted;
      saveCity3DPrefs({ ...loadCity3DPrefs(), rainMuted: next });
      setRainAudioMuted(next);
      sMuteBtn.textContent = next ? 'Sound: Muted' : 'Sound: On';
      sMuteBtn.classList.toggle('is-active', next);
    });
    const sMotionBtn = root.querySelector('#c3d-motion-btn');
    sMotionBtn.addEventListener('click', () => {
      reducedMotion = !reducedMotion;
      shopEng?.setReducedMotion(reducedMotion);
      sMotionBtn.textContent = `Motion: ${reducedMotion ? 'Off' : 'On'}`;
      sMotionBtn.classList.toggle('is-active', reducedMotion);
    });
    return;
  }

  // --- INTERIOR MODE ---
  if (currentMode === 'interior' && subjects.some((s) => s.id === currentInteriorSubjectId)) {
    const subject = subjects.find((s) => s.id === currentInteriorSubjectId);
    const { cat } = visualMap.get(subject.id);
    const subUnits = units
      .filter((u) => u.subjectId === subject.id)
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    // Real saved modules first (up to 5 on tables); NEVER hide or delete extras!
    const tableModules = [];
    for (let i = 0; i < 5; i++) {
      const u = subUnits[i];
      if (u) {
        tableModules.push({ id: u.id, unitId: u.id, title: u.title, status: u.status, source: 'real' });
      } else {
        tableModules.push({
          id: `empty-${subject.id}-${i}`,
          unitId: null,
          title: `Chapter ${i + 1} (empty)`,
          status: 'not_started',
          source: 'empty',
        });
      }
    }
    const extraUnits = subUnits.slice(5);

    root.innerHTML = `
      <section class="city3d-stage" aria-label="${escapeHtml(subject.name)} house interior">
        <div class="city3d-canvas-host" id="c3d-host"></div>
        <div class="c3d-labels-layer" id="c3d-labels"></div>
        <div class="c3d-fade" id="c3d-fade"></div>

        <div class="c3d-top">
          <div class="c3d-actions">
            <button type="button" class="c3d-btn c3d-back-btn" id="c3d-back-btn">← Back to city</button>
            <div class="c3d-pill">
              <h2 class="c3d-title">${escapeHtml(subject.name)} · ${escapeHtml(getRoomTheme(subject.colour).title)}</h2>
              <p class="c3d-sub">With ${escapeHtml(cat.name)} · ${subUnits.length} chapter${subUnits.length === 1 ? '' : 's'}</p>
            </div>
          </div>

          <div class="c3d-actions">
            <button type="button" class="c3d-btn c3d-btn-primary" id="c3d-notebook-btn">Notebook</button>
            <button type="button" class="c3d-btn" id="c3d-edit-house-btn">Edit house</button>
            <button type="button" class="c3d-btn ${prefs.lowDetail ? 'is-active' : ''}" id="c3d-detail-btn" aria-pressed="${String(prefs.lowDetail)}">
              Detail: ${prefs.lowDetail ? 'Low' : 'High'}
            </button>
            <button type="button" class="c3d-btn ${reducedMotion ? 'is-active' : ''}" id="c3d-motion-btn" aria-pressed="${String(reducedMotion)}">
              Motion: ${reducedMotion ? 'Off' : 'On'}
            </button>
          </div>
        </div>

        ${
          extraUnits.length > 0
            ? `<div class="c3d-extra-bar" role="status">
                 <span><strong>${subUnits.length} chapters saved:</strong> showing the first 5 on tables, plus <strong>${extraUnits.length}</strong> more right here (none hidden or deleted):</span>
                 <div class="c3d-extra-chips">
                   ${extraUnits
                     .map(
                       (eu) =>
                         `<button type="button" class="c3d-btn c3d-chip" data-extra-unit="${escapeHtml(eu.id)}">${escapeHtml(eu.title)} · ${escapeHtml(STATUS_LABELS[eu.status])}</button>`
                     )
                     .join('')}
                 </div>
               </div>`
            : ''
        }

        <div class="c3d-bottom">
          <div class="c3d-nav-stack">
            <div class="c3d-hint">
              <span class="c3d-legend-inline">
                <span class="c3d-legend-item"><span class="c3d-item-dot" style="background:#dfd3c8"></span>Resting</span>
                <span class="c3d-legend-item"><span class="c3d-item-dot" style="background:#ffc864"></span>Softly glowing</span>
                <span class="c3d-legend-item"><span class="c3d-item-dot" style="background:#77c285"></span>Sparkling</span>
              </span>
            </div>
          </div>

          <aside class="c3d-detail" id="c3d-detail" role="dialog" aria-labelledby="c3d-detail-title" hidden>
            <div class="c3d-detail-head">
              <div>
                <h3 class="c3d-detail-title" id="c3d-detail-title">Chapter</h3>
                <span class="c3d-badge" id="c3d-detail-badge">Item</span>
              </div>
              <button type="button" class="c3d-close" id="c3d-detail-close" aria-label="Close details">✕</button>
            </div>
            <p class="c3d-detail-body" id="c3d-detail-body"></p>
            <div class="c3d-detail-controls" id="c3d-detail-controls"></div>
          </aside>
        </div>
      </section>
    `;

    const hostEl = root.querySelector('#c3d-host');
    const labelsEl = root.querySelector('#c3d-labels');
    const detailEl = root.querySelector('#c3d-detail');
    const detailTitle = root.querySelector('#c3d-detail-title');
    const detailBadge = root.querySelector('#c3d-detail-badge');
    const detailBody = root.querySelector('#c3d-detail-body');
    const detailControls = root.querySelector('#c3d-detail-controls');
    const detailClose = root.querySelector('#c3d-detail-close');

    function openUnitInfo(mod, labelTitle) {
      if (mod.unitId) {
        openSubtopicsModal(mod.unitId, { itemLabel: labelTitle.split('·')[0].trim() });
        return;
      }
      detailTitle.textContent = mod.title;
      detailBadge.textContent = labelTitle;
      detailBody.textContent = 'Empty chapter slot — name it in Edit house to add subtopics!';
      detailControls.innerHTML = '';
      const actions = document.createElement('div');
      actions.className = 'c3d-detail-actions';
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'c3d-btn c3d-btn-primary';
      editBtn.textContent = 'Name chapter in Edit house';
      editBtn.addEventListener('click', () =>
        openEditHouseModal({
          subject,
          onDeleted: () => {
            currentMode = 'exterior';
            currentInteriorSubjectId = null;
          },
        })
      );
      actions.appendChild(editBtn);
      detailControls.appendChild(actions);
      detailEl.hidden = false;
    }

    const interior = createInteriorEngine({
      hostEl,
      labelsEl,
      subjectName: subject.name,
      subjectColour: subject.colour,
      catProfile: cat,
      modules: tableModules,
      lowDetail: prefs.lowDetail,
      reducedMotion,
      onSelect: (info) => {
        if (!info) return;
        if (info.kind === 'notebook') {
          openSubjectNotebookModal(subject.id);
          return;
        }
        if (info.slotIndex !== undefined) {
          openUnitInfo(tableModules[info.slotIndex], info.badge);
        } else {
          detailTitle.textContent = info.title;
          detailBadge.textContent = info.badge;
          detailBody.textContent = info.description;
          detailControls.innerHTML = '';
          detailEl.hidden = false;
        }
        interior.highlightLabel(info.id);
      },
    });

    if (!interior) {
      currentMode = 'exterior';
      renderCity3DView(root, { onSwitchTab });
      return;
    }
    activeInterior = interior;

    root.querySelectorAll('[data-extra-unit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const eu = extraUnits.find((u) => u.id === btn.dataset.extraUnit);
        if (eu) {
          openUnitInfo(
            { id: eu.id, unitId: eu.id, title: eu.title, status: eu.status },
            `Extra chapter · ${STATUS_LABELS[eu.status]}`
          );
          interior.highlightLabel(null);
        }
      });
    });

    detailClose.addEventListener('click', () => {
      detailEl.hidden = true;
      interior.highlightLabel(null);
    });

    root.querySelector('#c3d-back-btn').addEventListener('click', () => {
      currentMode = 'exterior';
      currentInteriorSubjectId = null;
      renderCity3DView(root, { onSwitchTab });
    });

    root.querySelector('#c3d-notebook-btn').addEventListener('click', () =>
      openSubjectNotebookModal(subject.id)
    );

    root.querySelector('#c3d-edit-house-btn').addEventListener('click', () =>
      openEditHouseModal({
        subject,
        onDeleted: () => {
          currentMode = 'exterior';
          currentInteriorSubjectId = null;
        },
      })
    );

    root.querySelector('#c3d-detail-btn').addEventListener('click', () => {
      const nextLow = !loadCity3DPrefs().lowDetail;
      saveCity3DPrefs({ lowDetail: nextLow });
      renderCity3DView(root, { onSwitchTab });
    });

    const motionBtn = root.querySelector('#c3d-motion-btn');
    motionBtn.addEventListener('click', () => {
      reducedMotion = !reducedMotion;
      saveCity3DPrefs({ reducedMotion });
      interior.setReducedMotion(reducedMotion);
      motionBtn.textContent = `Motion: ${reducedMotion ? 'Off' : 'On'}`;
      motionBtn.setAttribute('aria-pressed', String(reducedMotion));
      motionBtn.classList.toggle('is-active', reducedMotion);
    });
    return;
  }

  // --- EXTERIOR MODE ---
  const semTitle = activeSemester ? activeSemester.name : 'Purrfect City Valley';
  const summaryText = activeSemester
    ? `${subjects.length} house${subjects.length === 1 ? '' : 's'} · ${subjects.length} cat${subjects.length === 1 ? '' : 's'} · ${doneCount}/${units.length} chapters sparkling`
    : 'Click "+ Add house" or load the sample 5-house semester in Manage!';

  root.innerHTML = `
    <section class="city3d-stage" aria-label="3D Purrfect City Village">
      <div class="city3d-canvas-host" id="c3d-host"></div>
      <div class="c3d-fade" id="c3d-fade"></div>

      <div class="c3d-top">
        <div class="c3d-actions">
          <div class="c3d-pill">
            <h2 class="c3d-title">${escapeHtml(semTitle)}</h2>
            <p class="c3d-sub">${escapeHtml(summaryText)}</p>
          </div>
          <div class="c3d-mode-switch" role="group" aria-label="Cat exploration mode">
            <button type="button" class="c3d-mode-btn ${prefs.catMode !== 'roam' ? 'is-active' : ''}" data-cat-mode="visit" aria-pressed="${String(prefs.catMode !== 'roam')}">Visit mode</button>
            <button type="button" class="c3d-mode-btn ${prefs.catMode === 'roam' ? 'is-active' : ''}" data-cat-mode="roam" aria-pressed="${String(prefs.catMode === 'roam')}">Roam mode</button>
          </div>
        </div>

        <div class="c3d-actions">
          <button type="button" class="c3d-btn c3d-btn-primary" id="c3d-add-house-btn">+ Add house</button>
          <button type="button" class="c3d-btn" id="c3d-reset-btn">Reset view</button>
          <button type="button" class="c3d-btn ${prefs.rainOn ? 'is-active' : ''}" id="c3d-rain-btn" aria-pressed="${String(prefs.rainOn)}">
            Rain: ${prefs.rainOn ? 'On' : 'Off'}
          </button>
          <button type="button" class="c3d-btn ${prefs.rainMuted ? 'is-active' : ''}" id="c3d-mute-btn" aria-pressed="${String(prefs.rainMuted)}" title="Mute or unmute soft rain sound">
            ${prefs.rainMuted ? 'Sound: Muted' : 'Sound: On'}
          </button>
          <button type="button" class="c3d-btn ${prefs.lowDetail ? 'is-active' : ''}" id="c3d-detail-btn" aria-pressed="${String(prefs.lowDetail)}">
            Detail: ${prefs.lowDetail ? 'Low' : 'High'}
          </button>
          <button type="button" class="c3d-btn ${reducedMotion ? 'is-active' : ''}" id="c3d-motion-btn" aria-pressed="${String(reducedMotion)}">
            Motion: ${reducedMotion ? 'Off' : 'On'}
          </button>
        </div>
      </div>

      <div class="c3d-bottom">
        <div class="c3d-nav-stack">
          <div class="c3d-chips" role="group" aria-label="Houses and landmarks">
            <button type="button" class="c3d-btn c3d-chip is-active" data-c3d-focus="square">Overview</button>
            <button type="button" class="c3d-btn c3d-chip" data-c3d-focus="my-cat">My Cat</button>
            <button type="button" class="c3d-btn c3d-chip" data-c3d-focus="fountain">Fish Fountain</button>
            <button type="button" class="c3d-btn c3d-chip" data-c3d-focus="post-office">Post Office</button>
            <button type="button" class="c3d-btn c3d-chip" data-c3d-focus="pool">Pool</button>
            ${subjects
              .map((sub) => {
                const { cat } = visualMap.get(sub.id);
                return `<button type="button" class="c3d-btn c3d-chip" data-c3d-focus="sub:${escapeHtml(sub.id)}">${escapeHtml(sub.name)} · ${escapeHtml(cat.name)}</button>`;
              })
              .join('')}
          </div>
          <div class="c3d-hint" id="c3d-mode-hint">${
            prefs.catMode === 'roam'
              ? 'Roam mode: doors stay closed! WASD/Arrows or tap anywhere · Shift run · Space jump onto low roofs · splash in stream & puddles'
              : 'Visit mode: WASD / Arrows or tap ground to walk · Click a cloud for gentle rain · Click any house or shop to enter'
          }</div>
        </div>

        <div class="c3d-roam-bar" id="c3d-roam-bar" role="group" aria-label="Roam cat actions" ${prefs.catMode === 'roam' ? '' : 'hidden'}>
          <button type="button" class="c3d-roam-btn" id="roam-run-btn" aria-pressed="false">Run</button>
          <button type="button" class="c3d-roam-btn" id="roam-jump-btn">Jump</button>
          <button type="button" class="c3d-roam-btn" data-roam-pose="sit" aria-pressed="false">Sit</button>
          <button type="button" class="c3d-roam-btn" data-roam-pose="stretch" aria-pressed="false">Stretch</button>
          <button type="button" class="c3d-roam-btn" data-roam-pose="nap" aria-pressed="false">Nap</button>
          <button type="button" class="c3d-roam-btn" id="roam-pad-btn" aria-pressed="false">D-pad</button>
        </div>

        <div class="c3d-dpad" id="c3d-dpad" aria-label="Touch movement controls" ${prefs.catMode === 'roam' ? '' : 'hidden'}>
          <span class="c3d-dpad-spacer"></span>
          <button type="button" class="c3d-dpad-btn" data-dpad="0,-1" aria-label="Move forward">▲</button>
          <span class="c3d-dpad-spacer"></span>
          <button type="button" class="c3d-dpad-btn" data-dpad="-1,0" aria-label="Move left">◀</button>
          <button type="button" class="c3d-dpad-btn" id="dpad-jump-btn" aria-label="Jump">⤒</button>
          <button type="button" class="c3d-dpad-btn" data-dpad="1,0" aria-label="Move right">▶</button>
          <span class="c3d-dpad-spacer"></span>
          <button type="button" class="c3d-dpad-btn" data-dpad="0,1" aria-label="Move backward">▼</button>
          <span class="c3d-dpad-spacer"></span>
        </div>

        <button type="button" class="c3d-btn c3d-btn-primary c3d-enter-prompt" id="c3d-enter-prompt" hidden>Enter house (E)</button>

        <aside class="c3d-detail" id="c3d-detail" role="dialog" aria-labelledby="c3d-detail-title" hidden>
          <div class="c3d-detail-head">
            <div>
              <h3 class="c3d-detail-title" id="c3d-detail-title">Town Square</h3>
              <span class="c3d-badge" id="c3d-detail-badge">Landmark</span>
            </div>
            <button type="button" class="c3d-close" id="c3d-detail-close" aria-label="Close details">✕</button>
          </div>
          <p class="c3d-detail-body" id="c3d-detail-body"></p>
          <div class="c3d-detail-controls" id="c3d-detail-controls"></div>
        </aside>
      </div>
    </section>
  `;

  const hostEl = root.querySelector('#c3d-host');
  const fadeEl = root.querySelector('#c3d-fade');
  const detailEl = root.querySelector('#c3d-detail');
  const detailTitle = root.querySelector('#c3d-detail-title');
  const detailBadge = root.querySelector('#c3d-detail-badge');
  const detailBody = root.querySelector('#c3d-detail-body');
  const detailControls = root.querySelector('#c3d-detail-controls');
  const detailClose = root.querySelector('#c3d-detail-close');
  const enterPromptBtn = root.querySelector('#c3d-enter-prompt');
  const focusBtns = root.querySelectorAll('[data-c3d-focus]');
  let nearbySubjectId = null;

  enterPromptBtn.addEventListener('click', () => {
    if (!nearbySubjectId) return;
    if (nearbySubjectId.startsWith('shop:')) {
      const keyMap = { 'shop:cat-café': 'cafe', 'shop:fish-bakery': 'bakery', 'shop:yarn-store': 'yarn', 'shop:bookshop': 'books' };
      const titleMap = { 'shop:cat-café': 'Cat Café', 'shop:fish-bakery': 'Fish Bakery', 'shop:yarn-store': 'Yarn Store', 'shop:bookshop': 'Bookshop' };
      enterShop(nearbySubjectId, keyMap[nearbySubjectId] || 'cafe', titleMap[nearbySubjectId] || 'Shop');
    } else {
      enterHouse(nearbySubjectId);
    }
  });

  function enterShop(shopId, shopKey, shopTitle) {
    if (!engine) return;
    detailEl.hidden = true;
    engine.swingShopDoorOpen(shopId, {
      onEntered: () => {
        fadeEl.classList.add('is-visible');
        setTimeout(() => {
          currentMode = 'shop';
          currentShopKey = shopKey;
          currentShopTitle = shopTitle;
          renderCity3DView(root, { onSwitchTab });
        }, 160);
      },
    });
  }

  function enterHouse(subjectId) {
    if (!engine) return;
    detailEl.hidden = true;
    engine.swingDoorOpen(subjectId, {
      onEntered: () => {
        fadeEl.classList.add('is-visible');
        setTimeout(() => {
          currentMode = 'interior';
          currentInteriorSubjectId = subjectId;
          renderCity3DView(root, { onSwitchTab });
        }, 160);
      },
    });
  }

  function showInfo(info, focusId = info?.focusId || info?.id) {
    if (!info) return;
    detailTitle.textContent = info.title;
    detailBadge.textContent = info.badge;
    detailBody.textContent = info.description;
    detailControls.innerHTML = '';

    const actions = document.createElement('div');
    actions.className = 'c3d-detail-actions';

    if (info.subjectId) {
      const sub = subjects.find((s) => s.id === info.subjectId);
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'c3d-btn c3d-btn-primary';
      openBtn.textContent = 'Open door →';
      openBtn.addEventListener('click', () => enterHouse(info.subjectId));
      actions.appendChild(openBtn);

      if (sub) {
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'c3d-btn';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', () => openEditHouseModal({ subject: sub }));
        actions.appendChild(editBtn);
      }

      const logBtn = document.createElement('button');
      logBtn.type = 'button';
      logBtn.className = 'c3d-btn';
      logBtn.textContent = '+ Log';
      logBtn.addEventListener('click', () => openQuickLogModal({ subjectId: info.subjectId }));
      actions.appendChild(logBtn);
    } else if (info.kind === 'pad') {
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'c3d-btn c3d-btn-primary';
      addBtn.textContent = '+ Add house here';
      addBtn.addEventListener('click', () => openAddHouseModal());
      actions.appendChild(addBtn);
    }

    if (actions.children.length > 0) detailControls.appendChild(actions);

    detailEl.hidden = false;
    focusBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.c3dFocus === focusId));
  }

  function clearInfo() {
    detailEl.hidden = true;
  }

  const rainBtn = root.querySelector('#c3d-rain-btn');
  const muteBtn = root.querySelector('#c3d-mute-btn');
  setRainAudioMuted(prefs.rainMuted);
  setRainAudioPlaying(prefs.rainOn);

  function syncRainUI(isOn) {
    saveCity3DPrefs({ ...loadCity3DPrefs(), rainOn: isOn });
    setRainAudioPlaying(isOn);
    rainBtn.textContent = `Rain: ${isOn ? 'On' : 'Off'}`;
    rainBtn.setAttribute('aria-pressed', String(isOn));
    rainBtn.classList.toggle('is-active', isOn);
    showToast(isOn ? 'Gentle rain started — click any cloud to stop.' : 'Skies clearing up!');
  }

  muteBtn.addEventListener('click', () => {
    const cur = loadCity3DPrefs();
    const nextMuted = !cur.rainMuted;
    saveCity3DPrefs({ ...cur, rainMuted: nextMuted });
    setRainAudioMuted(nextMuted);
    engine?.setMuted(nextMuted);
    muteBtn.textContent = nextMuted ? 'Sound: Muted' : 'Sound: On';
    muteBtn.setAttribute('aria-pressed', String(nextMuted));
    muteBtn.classList.toggle('is-active', nextMuted);
    showToast(nextMuted ? 'Sound muted.' : 'Sound on.');
  });

  const engine = createCityEngine({
    hostEl,
    subjects,
    units,
    pendingTaskCount: getPendingTaskCount(activeSemester?.id),
    lowDetail: prefs.lowDetail,
    rainOn: prefs.rainOn,
    rainMuted: prefs.rainMuted,
    catMode: prefs.catMode,
    reducedMotion,
    initialCamera: savedCamera,
    onSelect: showInfo,
    onEnterHouse: enterHouse,
    onEnterShop: enterShop,
    onOpenPostOffice: () => openPostOfficeModal(),
    onToggleRain: syncRainUI,
    onCatGreet: (catName) => {
      showToast(`${catName}: Meow! 🐾`);
    },
    onPoseChange: (pose) => {
      activePose = pose;
      poseBtns.forEach((pb) => {
        const on = pb.dataset.roamPose === activePose;
        pb.classList.toggle('is-active', on);
        pb.setAttribute('aria-pressed', String(on));
      });
    },
    onNearbyHouse: (targetId) => {
      nearbySubjectId = targetId;
      if (!targetId) {
        enterPromptBtn.hidden = true;
        return;
      }
      if (targetId.startsWith('shop:')) {
        const sLabel = targetId.replace('shop:', '').replace(/-/g, ' ');
        enterPromptBtn.textContent = `Enter ${sLabel} (E) →`;
        enterPromptBtn.hidden = false;
        return;
      }
      const sub = subjects.find((s) => s.id === targetId);
      if (sub) {
        enterPromptBtn.textContent = `Enter ${sub.name} (E) →`;
        enterPromptBtn.hidden = false;
      }
    },
  });

  if (!engine) {
    root.innerHTML = `
      <section class="city3d-stage">
        <div class="c3d-fallback">
          <div class="c3d-fallback-card">
            <h2 class="c3d-title">3D View Unavailable</h2>
            <p class="c3d-detail-body" style="margin:0.6rem 0 1rem">WebGL couldn't start, so you can keep using the rounded 2D City and Manage list view!</p>
            <button type="button" class="c3d-btn c3d-btn-primary" id="c3d-fallback-2d">Open 2D City</button>
          </div>
        </div>
      </section>
    `;
    root.querySelector('#c3d-fallback-2d')?.addEventListener('click', () => onSwitchTab('city'));
    return;
  }

  activeEngine = engine;

  detailClose.addEventListener('click', clearInfo);

  root.querySelector('#c3d-add-house-btn').addEventListener('click', () => openAddHouseModal());

  root.querySelector('#c3d-reset-btn').addEventListener('click', (e) => {
    e.currentTarget.blur();
    engine.closeAllDoors();
    engine.resetView();
    clearInfo();
    focusBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.c3dFocus === 'square'));
  });

  focusBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.c3dFocus;
      if (id === 'pool') {
        currentMode = 'shop';
        currentShopKey = 'pool';
        currentShopTitle = 'Garden Pool';
        renderCity3DView(root, { onSwitchTab });
        return;
      }
      const info = engine.focusById(id);
      if (id === 'square') {
        clearInfo();
        focusBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      } else if (id === 'post-office') {
        openPostOfficeModal();
      } else {
        showInfo(info, id);
      }
    });
  });

  rainBtn.addEventListener('click', () => {
    const nextRain = !loadCity3DPrefs().rainOn;
    engine.setRainOn(nextRain);
    syncRainUI(nextRain);
  });

  root.querySelector('#c3d-detail-btn').addEventListener('click', () => {
    const cur = loadCity3DPrefs();
    const nextLow = !cur.lowDetail;
    saveCity3DPrefs({ ...cur, lowDetail: nextLow });
    showToast(nextLow ? 'Switched to Low-Detail mode.' : 'Switched to High-Detail mode.');
    renderCity3DView(root, { onSwitchTab, preserveCamera: true });
  });

  const motionBtn = root.querySelector('#c3d-motion-btn');
  motionBtn.addEventListener('click', () => {
    reducedMotion = !reducedMotion;
    saveCity3DPrefs({ reducedMotion });
    engine.setReducedMotion(reducedMotion);
    motionBtn.textContent = `Motion: ${reducedMotion ? 'Off' : 'On'}`;
    motionBtn.setAttribute('aria-pressed', String(reducedMotion));
    motionBtn.classList.toggle('is-active', reducedMotion);
    showToast(reducedMotion ? 'Gentle motion paused.' : 'Gentle motion enabled.');
  });

  // --- Visit Mode ↔ Roam Mode switch + Roam action bar + Mobile D-pad ---
  const modeBtns = root.querySelectorAll('[data-cat-mode]');
  const roamBar = root.querySelector('#c3d-roam-bar');
  const modeHint = root.querySelector('#c3d-mode-hint');
  const dpad = root.querySelector('#c3d-dpad');
  const runBtn = root.querySelector('#roam-run-btn');
  const padBtn = root.querySelector('#roam-pad-btn');
  const poseBtns = root.querySelectorAll('[data-roam-pose]');
  let isRunToggled = false;
  let activePose = null;
  let dpadShown = false;

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.catMode === 'roam' ? 'roam' : 'visit';
      const cur = loadCity3DPrefs();
      saveCity3DPrefs({ ...cur, catMode: nextMode });
      engine.setCatMode(nextMode);
      modeBtns.forEach((b) => {
        const active = b.dataset.catMode === nextMode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      const isRoam = nextMode === 'roam';
      roamBar.hidden = !isRoam;
      dpad.hidden = !isRoam;
      if (!isRoam) {
        dpadShown = false;
        dpad.classList.remove('is-shown');
        padBtn.classList.remove('is-active');
        padBtn.setAttribute('aria-pressed', 'false');
        isRunToggled = false;
        runBtn.classList.remove('is-active');
        runBtn.setAttribute('aria-pressed', 'false');
        activePose = null;
        poseBtns.forEach((pb) => {
          pb.classList.remove('is-active');
          pb.setAttribute('aria-pressed', 'false');
        });
      }
      modeHint.textContent = isRoam
        ? 'Roam mode: doors stay closed! WASD/Arrows or tap anywhere · Shift run · Space jump onto low roofs · splash in stream & puddles'
        : 'Visit mode: WASD / Arrows or tap ground to walk · Click a cloud for gentle rain · Click any house or shop to enter';
      showToast(isRoam ? 'Roam mode on — doors stay closed, go explore!' : 'Visit mode on — click or walk up to any door to enter.');
    });
  });

  runBtn.addEventListener('click', (e) => {
    e.currentTarget.blur();
    isRunToggled = !isRunToggled;
    engine.setRunning(isRunToggled);
    runBtn.classList.toggle('is-active', isRunToggled);
    runBtn.setAttribute('aria-pressed', String(isRunToggled));
  });

  root.querySelector('#roam-jump-btn').addEventListener('click', (e) => {
    e.currentTarget.blur();
    engine.jump();
  });
  root.querySelector('#dpad-jump-btn').addEventListener('click', (e) => {
    e.currentTarget.blur();
    engine.jump();
  });

  poseBtns.forEach((pb) => {
    pb.addEventListener('click', (e) => {
      e.currentTarget.blur();
      const p = pb.dataset.roamPose;
      activePose = activePose === p ? null : p;
      engine.setActionPose(activePose);
      poseBtns.forEach((other) => {
        const on = other.dataset.roamPose === activePose;
        other.classList.toggle('is-active', on);
        other.setAttribute('aria-pressed', String(on));
      });
    });
  });

  padBtn.addEventListener('click', () => {
    dpadShown = !dpadShown;
    dpad.classList.toggle('is-shown', dpadShown);
    padBtn.classList.toggle('is-active', dpadShown);
    padBtn.setAttribute('aria-pressed', String(dpadShown));
  });

  root.querySelectorAll('[data-dpad]').forEach((db) => {
    const [dx, dz] = db.dataset.dpad.split(',').map(Number);
    const startMove = (ev) => {
      ev.preventDefault();
      db.classList.add('is-pressed');
      engine.setVirtualInput(dx, dz);
    };
    const stopMove = () => {
      db.classList.remove('is-pressed');
      engine.setVirtualInput(0, 0);
    };
    db.addEventListener('pointerdown', startMove);
    db.addEventListener('pointerup', stopMove);
    db.addEventListener('pointerleave', stopMove);
    db.addEventListener('pointercancel', stopMove);
  });
}
