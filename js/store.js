/**
 * LocalStorage-backed store for Purrfect City.
 * Every manual and log status change is tracked in `unit.statusHistory` so manual
 * unit statuses are never lost when logs are edited or deleted.
 */

import {
  NOTEBOOK_SECTIONS,
  SCHEMA_VERSION,
  STORAGE_KEY,
  SUBJECT_COLOURS,
  TASK_KINDS,
  UNIT_STATUSES,
  LOG_STATUSES,
  createEmptyState,
  createId,
  deriveUnitStatus,
  getNextSeq,
  validateImportData,
} from './schema.js';
import { buildSampleSemester } from './seed.js';
import { BOOK_COVER_THEMES, BOOK_STATUSES, cloneDefaultBooks } from './city3d/bookData.js';
import { isValidDateKey, nowLocalISO } from './time.js';
import { showSaveStatus } from './ui.js';

let state = createEmptyState();
let loadWarning = null;
const listeners = new Set();

function seedDefaultVillage() {
  const next = createEmptyState();
  const sample = buildSampleSemester(1);
  next.semesters.push(sample.semester);
  next.subjects.push(...sample.subjects);
  next.units.push(...sample.units);
  next.logs = [...sample.logs];
  next.settings.activeSemesterId = sample.semester.id;
  next.settings.lastSubjectId = sample.subjects[0].id;
  next.settings.hasSeeded = true;
  return next;
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      state = seedDefaultVillage();
      persist({ silentStatus: true });
      return;
    }
    const parsed = JSON.parse(raw);
    const result = validateImportData(parsed);
    if (!result.ok) {
      loadWarning = `Saved data could not be loaded safely (${result.error}). Starting fresh without overwriting your raw backup.`;
      state = createEmptyState();
      return;
    }
    state = result.data;
    // Only auto-seed when the user has NEVER seeded/edited before and everything is empty.
    // Once hasSeeded is true, sample data will NEVER overwrite or resurrect over user data!
    if (
      !state.settings.hasSeeded &&
      state.semesters.length === 0 &&
      state.subjects.length === 0 &&
      state.logs.length === 0 &&
      state.tasks.length === 0 &&
      state.notebookEntries.length === 0
    ) {
      state = seedDefaultVillage();
      persist({ silentStatus: true });
    } else if (!state.settings.hasSeeded) {
      state.settings.hasSeeded = true;
      persist({ silentStatus: true });
    }
  } catch (err) {
    loadWarning = 'Saved data in browser storage was unreadable. Starting fresh.';
    state = createEmptyState();
  }
}

function persist({ silentStatus = false } = {}) {
  try {
    state.settings.hasSeeded = true;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (!silentStatus) showSaveStatus(true);
    return true;
  } catch (err) {
    console.error('Purrfect City failed to save to localStorage:', err);
    showSaveStatus(false, '⚠ Could not save your changes! Browser storage may be full or blocked.');
    return false;
  }
}

function emit(event = { type: 'update' }) {
  persist();
  for (const listener of listeners) {
    listener(state, event);
  }
}

export function initStore() {
  loadInitialState();
  return { state, loadWarning };
}

export function getState() {
  return state;
}

export function clearLoadWarning() {
  loadWarning = null;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getActiveSemester() {
  if (!state.semesters.length) return null;
  return (
    state.semesters.find((s) => s.id === state.settings.activeSemesterId) ||
    state.semesters[0]
  );
}

export function setActiveSemester(semesterId) {
  if (!state.semesters.some((s) => s.id === semesterId)) return;
  state.settings.activeSemesterId = semesterId;
  emit({ type: 'semester:switch', semesterId });
}

// --- Semesters ---

export function addSemester(name) {
  const clean = (name || '').trim();
  if (!clean) throw new Error('Please enter a semester name.');
  const semester = {
    id: createId('sem'),
    name: clean,
    createdAt: nowLocalISO(),
  };
  state.semesters.push(semester);
  state.settings.activeSemesterId = semester.id;
  emit({ type: 'semester:add', semester });
  return semester;
}

export function updateSemester(semesterId, name) {
  const clean = (name || '').trim();
  if (!clean) throw new Error('Please enter a semester name.');
  const sem = state.semesters.find((s) => s.id === semesterId);
  if (!sem) throw new Error('Semester not found.');
  sem.name = clean;
  emit({ type: 'semester:update', semester: sem });
  return sem;
}

export function deleteSemester(semesterId) {
  const idx = state.semesters.findIndex((s) => s.id === semesterId);
  if (idx === -1) return;
  const removedSubjectIds = new Set(
    state.subjects.filter((sub) => sub.semesterId === semesterId).map((sub) => sub.id)
  );
  state.semesters.splice(idx, 1);
  state.subjects = state.subjects.filter((sub) => sub.semesterId !== semesterId);
  state.units = state.units.filter((u) => !removedSubjectIds.has(u.subjectId));
  state.logs = state.logs.filter((l) => l.semesterId !== semesterId);
  state.tasks = state.tasks.filter((t) => t.semesterId !== semesterId);
  state.notebookEntries = state.notebookEntries.filter((n) => n.semesterId !== semesterId);

  if (state.settings.activeSemesterId === semesterId) {
    state.settings.activeSemesterId = state.semesters[0]?.id || null;
  }
  if (removedSubjectIds.has(state.settings.lastSubjectId)) {
    state.settings.lastSubjectId = null;
  }
  emit({ type: 'semester:delete', semesterId });
}

// --- Subjects (Districts) ---

export function addSubject({ semesterId, name, catName = null, colour, examDate }) {
  const clean = (name || '').trim();
  if (!clean) throw new Error('Please enter a subject name.');
  if (!state.semesters.some((s) => s.id === semesterId)) {
    throw new Error('Please create or select a semester first.');
  }
  const cleanDate = examDate ? examDate.trim() : null;
  if (cleanDate && !isValidDateKey(cleanDate)) {
    throw new Error('Please enter a valid exam date.');
  }
  const cleanCat = typeof catName === 'string' && catName.trim() ? catName.trim() : null;
  const validColour = SUBJECT_COLOURS.some((c) => c.id === colour)
    ? colour
    : SUBJECT_COLOURS[state.subjects.length % SUBJECT_COLOURS.length].id;

  const subject = {
    id: createId('sub'),
    semesterId,
    name: clean,
    catName: cleanCat,
    colour: validColour,
    examDate: cleanDate,
    createdAt: nowLocalISO(),
  };
  state.subjects.push(subject);
  state.settings.lastSubjectId = subject.id;
  emit({ type: 'subject:add', subject });
  return subject;
}

export function updateSubject(subjectId, { name, catName, colour, examDate }) {
  const subject = state.subjects.find((s) => s.id === subjectId);
  if (!subject) throw new Error('Subject not found.');
  const clean = (name ?? subject.name).trim();
  if (!clean) throw new Error('Please enter a subject name.');
  const cleanDate = examDate === undefined ? subject.examDate : (examDate ? examDate.trim() : null);
  if (cleanDate && !isValidDateKey(cleanDate)) {
    throw new Error('Please enter a valid exam date.');
  }
  subject.name = clean;
  if (catName !== undefined) {
    subject.catName = typeof catName === 'string' && catName.trim() ? catName.trim() : null;
  }
  if (colour && SUBJECT_COLOURS.some((c) => c.id === colour)) {
    subject.colour = colour;
  }
  subject.examDate = cleanDate;
  emit({ type: 'subject:update', subject });
  return subject;
}

export function deleteSubject(subjectId) {
  const idx = state.subjects.findIndex((s) => s.id === subjectId);
  if (idx === -1) return;
  state.subjects.splice(idx, 1);
  state.units = state.units.filter((u) => u.subjectId !== subjectId);
  state.logs = state.logs.filter((l) => l.subjectId !== subjectId);
  // Detach subjectId on tasks or remove? Keep checklist task safe with subjectId: null so student never loses a due date!
  for (const t of state.tasks) {
    if (t.subjectId === subjectId) t.subjectId = null;
  }
  state.notebookEntries = state.notebookEntries.filter((n) => n.subjectId !== subjectId);
  if (state.settings.lastSubjectId === subjectId) {
    state.settings.lastSubjectId = null;
  }
  emit({ type: 'subject:delete', subjectId });
}

// --- Units (Plots & Cat Houses) ---

export function addUnit({ subjectId, title }) {
  const clean = (title || '').trim();
  if (!clean) throw new Error('Please enter a unit title.');
  if (!state.subjects.some((s) => s.id === subjectId)) {
    throw new Error('Please select a valid subject.');
  }
  const existing = state.units.filter((u) => u.subjectId === subjectId);
  const unit = {
    id: createId('unit'),
    subjectId,
    title: clean,
    status: 'not_started',
    statusHistory: [],
    subtopics: [],
    order: existing.length,
  };
  state.units.push(unit);
  emit({ type: 'unit:add', unit });
  return unit;
}

export function updateUnit(unitId, { title }) {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit) throw new Error('Unit not found.');
  const clean = (title || '').trim();
  if (!clean) throw new Error('Please enter a unit title.');
  unit.title = clean;
  // Keep snapshot in logs aligned only when empty; historical titles stay meaningful
  emit({ type: 'unit:update', unit });
  return unit;
}

/**
 * Record a manual status change in `statusHistory`.
 * Because manual changes are first-class history entries, editing or deleting
 * study logs will never erase them.
 */
export function setUnitStatusManual(unitId, status) {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit) throw new Error('Unit not found.');
  if (!UNIT_STATUSES.includes(status)) {
    throw new Error('Invalid unit status.');
  }
  if (!Array.isArray(unit.statusHistory)) unit.statusHistory = [];
  unit.statusHistory.push({
    id: createId('sh'),
    status,
    source: 'manual',
    logId: null,
    changedAt: nowLocalISO(),
    seq: getNextSeq(state),
  });
  unit.status = deriveUnitStatus(unit.statusHistory);
  emit({ type: 'unit:status', unit, status, source: 'manual' });
  return unit;
}

export function deleteUnit(unitId) {
  const idx = state.units.findIndex((u) => u.id === unitId);
  if (idx === -1) return;
  const removed = state.units[idx];
  state.units.splice(idx, 1);
  // Preserve historical logs even if their unit is deleted
  for (const log of state.logs) {
    if (log.unitId === unitId) {
      log.unitTitle = log.unitTitle || removed.title;
      log.unitId = null;
    }
  }
  emit({ type: 'unit:delete', unitId });
}

/**
 * Sync a unit's visual status from its subtopics ONLY when the user explicitly
 * changes a subtopic (never overwrites pre-existing module statuses on load/add).
 */
function syncStatusFromSubtopics(unit) {
  const subs = Array.isArray(unit.subtopics) ? unit.subtopics : [];
  const doneCount = subs.filter((s) => s.done).length;
  const nextStatus =
    subs.length === 0 || doneCount === 0
      ? 'not_started'
      : doneCount === subs.length
        ? 'done'
        : 'in_progress';

  if (!Array.isArray(unit.statusHistory)) unit.statusHistory = [];
  unit.statusHistory.push({
    id: createId('sh'),
    status: nextStatus,
    source: 'subtopics',
    logId: null,
    changedAt: nowLocalISO(),
    seq: getNextSeq(state),
  });
  unit.status = deriveUnitStatus(unit.statusHistory);
}

/**
 * Add one or many subtopics (multi-line paste supported!).
 * Leaves existing unit status untouched until a subtopic is ticked/unticked/removed.
 */
export function addSubtopics(unitId, rawText) {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit) throw new Error('Chapter not found.');
  if (!Array.isArray(unit.subtopics)) unit.subtopics = [];

  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]+|\d+[.)])\s*/, '').trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) throw new Error('Please enter at least one subtopic.');

  const added = [];
  const now = nowLocalISO();
  for (const title of lines) {
    const st = {
      id: createId('subt'),
      title: title.slice(0, 120),
      done: false,
      createdAt: now,
    };
    unit.subtopics.push(st);
    added.push(st);
  }
  emit({ type: 'subtopic:add', unit, added });
  return added;
}

export function updateSubtopic(unitId, subtopicId, { title }) {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit || !Array.isArray(unit.subtopics)) throw new Error('Chapter not found.');
  const st = unit.subtopics.find((s) => s.id === subtopicId);
  if (!st) throw new Error('Subtopic not found.');
  const clean = (title || '').trim();
  if (!clean) throw new Error('Please enter a subtopic name.');
  st.title = clean.slice(0, 120);
  emit({ type: 'subtopic:update', unit, subtopic: st });
  return st;
}

export function toggleSubtopic(unitId, subtopicId) {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit || !Array.isArray(unit.subtopics)) throw new Error('Chapter not found.');
  const st = unit.subtopics.find((s) => s.id === subtopicId);
  if (!st) throw new Error('Subtopic not found.');
  st.done = !st.done;
  syncStatusFromSubtopics(unit);
  emit({ type: 'subtopic:toggle', unit, subtopic: st });
  return { subtopic: st, unit };
}

export function moveSubtopic(unitId, subtopicId, direction) {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit || !Array.isArray(unit.subtopics)) return;
  const idx = unit.subtopics.findIndex((s) => s.id === subtopicId);
  if (idx === -1) return;
  const targetIdx = idx + direction;
  if (targetIdx < 0 || targetIdx >= unit.subtopics.length) return;
  const [item] = unit.subtopics.splice(idx, 1);
  unit.subtopics.splice(targetIdx, 0, item);
  emit({ type: 'subtopic:reorder', unit });
}

export function deleteSubtopic(unitId, subtopicId) {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit || !Array.isArray(unit.subtopics)) return null;
  const idx = unit.subtopics.findIndex((s) => s.id === subtopicId);
  if (idx === -1) return null;
  const [removed] = unit.subtopics.splice(idx, 1);
  const prevStatusHistoryLen = Array.isArray(unit.statusHistory) ? unit.statusHistory.length : 0;
  syncStatusFromSubtopics(unit);
  emit({ type: 'subtopic:delete', unit, subtopic: removed });
  return { item: removed, index: idx, prevStatusHistoryLen };
}

export function restoreSubtopic(unitId, { item, index, prevStatusHistoryLen }) {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit || !item) return;
  if (!Array.isArray(unit.subtopics)) unit.subtopics = [];
  const safeIdx = Math.max(0, Math.min(index, unit.subtopics.length));
  unit.subtopics.splice(safeIdx, 0, item);
  if (typeof prevStatusHistoryLen === 'number' && unit.statusHistory.length > prevStatusHistoryLen) {
    unit.statusHistory.length = prevStatusHistoryLen;
    unit.status = deriveUnitStatus(unit.statusHistory);
  } else {
    syncStatusFromSubtopics(unit);
  }
  emit({ type: 'subtopic:restore', unit, subtopic: item });
}

// --- Study Logs ---

export function addLog({ subjectId, unitId, minutes, status, notes, loggedAt }) {
  const subject = state.subjects.find((s) => s.id === subjectId);
  if (!subject) throw new Error('Please select a subject.');
  const mins = Math.round(Number(minutes));
  if (!Number.isFinite(mins) || mins < 1 || mins > 1440) {
    throw new Error('Minutes must be between 1 and 1440.');
  }
  if (!LOG_STATUSES.includes(status)) {
    throw new Error('Please choose "In progress" or "Done".');
  }

  let unit = null;
  if (unitId) {
    unit = state.units.find((u) => u.id === unitId && u.subjectId === subjectId) || null;
  }

  const timestamp = loggedAt && !Number.isNaN(Date.parse(loggedAt))
    ? loggedAt
    : nowLocalISO();

  const log = {
    id: createId('log'),
    semesterId: subject.semesterId,
    subjectId: subject.id,
    unitId: unit ? unit.id : null,
    unitTitle: unit ? unit.title : '',
    minutes: mins,
    status,
    notes: (notes || '').trim(),
    loggedAt: timestamp,
  };

  state.logs.unshift(log);
  state.settings.lastSubjectId = subject.id;

  if (unit) {
    if (!Array.isArray(unit.statusHistory)) unit.statusHistory = [];
    unit.statusHistory.push({
      id: createId('sh'),
      status,
      source: 'log',
      logId: log.id,
      changedAt: timestamp,
      seq: getNextSeq(state),
    });
    unit.status = deriveUnitStatus(unit.statusHistory);
  }

  emit({ type: 'log:add', log, unit });
  return log;
}

/**
 * Update an existing log and update ONLY that log's `statusHistory` entry,
 * leaving all manual status entries intact.
 */
export function updateLog(logId, { subjectId, unitId, minutes, status, notes }) {
  const log = state.logs.find((l) => l.id === logId);
  if (!log) throw new Error('Log entry not found.');

  const newSubject = state.subjects.find((s) => s.id === (subjectId ?? log.subjectId));
  if (!newSubject) throw new Error('Please select a valid subject.');

  const mins = Math.round(Number(minutes ?? log.minutes));
  if (!Number.isFinite(mins) || mins < 1 || mins > 1440) {
    throw new Error('Minutes must be between 1 and 1440.');
  }
  const newStatus = status ?? log.status;
  if (!LOG_STATUSES.includes(newStatus)) {
    throw new Error('Please choose "In progress" or "Done".');
  }

  const prevUnitId = log.unitId;
  const targetUnitId = unitId === undefined ? prevUnitId : (unitId || null);
  const nextUnit = targetUnitId
    ? state.units.find((u) => u.id === targetUnitId && u.subjectId === newSubject.id) || null
    : null;

  // Remove old log entry from previous unit if the log moved to a different unit
  if (prevUnitId && prevUnitId !== (nextUnit?.id || null)) {
    const oldUnit = state.units.find((u) => u.id === prevUnitId);
    if (oldUnit && Array.isArray(oldUnit.statusHistory)) {
      oldUnit.statusHistory = oldUnit.statusHistory.filter(
        (entry) => !(entry.source === 'log' && entry.logId === log.id)
      );
      oldUnit.status = deriveUnitStatus(oldUnit.statusHistory);
    }
  }

  log.semesterId = newSubject.semesterId;
  log.subjectId = newSubject.id;
  log.unitId = nextUnit ? nextUnit.id : null;
  log.unitTitle = nextUnit ? nextUnit.title : '';
  log.minutes = mins;
  log.status = newStatus;
  log.notes = (notes ?? log.notes).trim();

  // Update only this log's statusHistory entry on the target unit
  if (nextUnit) {
    if (!Array.isArray(nextUnit.statusHistory)) nextUnit.statusHistory = [];
    const existingEntry = nextUnit.statusHistory.find(
      (entry) => entry.source === 'log' && entry.logId === log.id
    );
    if (existingEntry) {
      existingEntry.status = newStatus;
    } else {
      nextUnit.statusHistory.push({
        id: createId('sh'),
        status: newStatus,
        source: 'log',
        logId: log.id,
        changedAt: log.loggedAt,
        seq: getNextSeq(state),
      });
    }
    nextUnit.status = deriveUnitStatus(nextUnit.statusHistory);
  }

  emit({ type: 'log:update', log });
  return log;
}

/**
 * Delete a log entry and remove ONLY that log's entry from `unit.statusHistory`.
 * Any manual unit status changes remain untouched.
 */
export function deleteLog(logId) {
  const idx = state.logs.findIndex((l) => l.id === logId);
  if (idx === -1) return;
  const [removed] = state.logs.splice(idx, 1);

  if (removed.unitId) {
    const unit = state.units.find((u) => u.id === removed.unitId);
    if (unit && Array.isArray(unit.statusHistory)) {
      unit.statusHistory = unit.statusHistory.filter(
        (entry) => !(entry.source === 'log' && entry.logId === removed.id)
      );
      unit.status = deriveUnitStatus(unit.statusHistory);
    }
  }

  emit({ type: 'log:delete', logId, log: removed });
}

// --- Unified Post Office Tasks (shared single source of truth with Subject Notebooks!) ---

export function addTask({ semesterId, subjectId = null, kind = 'pending', title, dueDate = null, note = '' }) {
  const cleanTitle = (title || '').trim();
  if (!cleanTitle) throw new Error('Please enter a title.');
  if (!TASK_KINDS.includes(kind)) throw new Error('Invalid checklist category.');
  const sem = state.semesters.find((s) => s.id === semesterId);
  if (!sem) throw new Error('Please create or select a semester first.');

  const cleanDate = dueDate ? dueDate.trim() : null;
  if (cleanDate && !isValidDateKey(cleanDate)) {
    throw new Error('Please enter a valid due date.');
  }

  const validSubjectId =
    subjectId && state.subjects.some((s) => s.id === subjectId && s.semesterId === sem.id)
      ? subjectId
      : null;

  const task = {
    id: createId('task'),
    semesterId: sem.id,
    subjectId: validSubjectId,
    kind,
    title: cleanTitle,
    dueDate: cleanDate,
    note: (note || '').trim(),
    done: false,
    completedAt: null,
    createdAt: nowLocalISO(),
  };
  state.tasks.push(task);
  emit({ type: 'task:add', task });
  return task;
}

export function updateTask(taskId, patch = {}) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) throw new Error('Checklist item not found.');

  if (patch.title !== undefined) {
    const clean = patch.title.trim();
    if (!clean) throw new Error('Please enter a title.');
    task.title = clean;
  }
  if (patch.kind !== undefined) {
    if (!TASK_KINDS.includes(patch.kind)) throw new Error('Invalid checklist category.');
    task.kind = patch.kind;
  }
  if (patch.subjectId !== undefined) {
    task.subjectId =
      patch.subjectId && state.subjects.some((s) => s.id === patch.subjectId)
        ? patch.subjectId
        : null;
  }
  if (patch.dueDate !== undefined) {
    const cleanDate = patch.dueDate ? patch.dueDate.trim() : null;
    if (cleanDate && !isValidDateKey(cleanDate)) {
      throw new Error('Please enter a valid due date.');
    }
    task.dueDate = cleanDate;
  }
  if (patch.note !== undefined) {
    task.note = (patch.note || '').trim();
  }
  emit({ type: 'task:update', task });
  return task;
}

export function toggleTaskDone(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) throw new Error('Checklist item not found.');
  task.done = !task.done;
  task.completedAt = task.done ? nowLocalISO() : null;
  emit({ type: 'task:toggle', task });
  return task;
}

export function deleteTask(taskId) {
  const idx = state.tasks.findIndex((t) => t.id === taskId);
  if (idx === -1) return;
  const [removed] = state.tasks.splice(idx, 1);
  emit({ type: 'task:delete', taskId, task: removed });
}

export function getPendingTaskCount(semesterId) {
  if (!semesterId) return 0;
  return state.tasks.filter((t) => t.semesterId === semesterId && !t.done).length;
}

// --- Subject Notebook Entries (pending_work lives in `state.tasks`, NOT duplicated here!) ---

export function addNotebookEntry({ semesterId, subjectId, section, title, body = '' }) {
  if (!NOTEBOOK_SECTIONS.includes(section)) {
    throw new Error('Invalid notebook section.');
  }
  const cleanTitle = (title || '').trim();
  if (!cleanTitle) throw new Error('Please enter a title.');
  const subject = state.subjects.find((s) => s.id === subjectId && s.semesterId === semesterId);
  if (!subject) throw new Error('Subject not found.');

  const now = nowLocalISO();
  const entry = {
    id: createId('note'),
    semesterId,
    subjectId,
    section,
    title: cleanTitle,
    body: (body || '').trim(),
    createdAt: now,
    updatedAt: now,
  };
  state.notebookEntries.unshift(entry);
  emit({ type: 'notebook:add', entry });
  return entry;
}

export function updateNotebookEntry(entryId, patch = {}, { silent = false } = {}) {
  const entry = state.notebookEntries.find((n) => n.id === entryId);
  if (!entry) throw new Error('Notebook entry not found.');
  if (patch.title !== undefined) {
    entry.title = (patch.title || '').trim() || 'Untitled note';
  }
  if (patch.body !== undefined) {
    entry.body = String(patch.body ?? '');
  }
  if (patch.section !== undefined && NOTEBOOK_SECTIONS.includes(patch.section)) {
    entry.section = patch.section;
  }
  entry.updatedAt = nowLocalISO();
  if (silent) {
    persist();
    return entry;
  }
  emit({ type: 'notebook:update', entry });
  return entry;
}

export function deleteNotebookEntry(entryId) {
  const idx = state.notebookEntries.findIndex((n) => n.id === entryId);
  if (idx === -1) return;
  const [removed] = state.notebookEntries.splice(idx, 1);
  emit({ type: 'notebook:delete', entryId, entry: removed });
}

// --- Relax Bookstore (K-Drama Shelf) ---

export function getRelaxBooks() {
  if (!Array.isArray(state.relaxBooks)) {
    state.relaxBooks = cloneDefaultBooks();
  }
  return state.relaxBooks;
}

export function addRelaxBook({ title, status = 'to_watch', note = '', coverTheme = 'sage' }) {
  const cleanTitle = (title || '').trim();
  if (!cleanTitle) throw new Error('Please enter a book title.');
  const validStatus = BOOK_STATUSES.includes(status) ? status : 'to_watch';
  const validTheme = BOOK_COVER_THEMES.some((t) => t.id === coverTheme) ? coverTheme : 'sage';
  if (!Array.isArray(state.relaxBooks)) {
    state.relaxBooks = cloneDefaultBooks();
  }
  const book = {
    id: createId('book'),
    title: cleanTitle,
    status: validStatus,
    note: String(note || ''),
    coverTheme: validTheme,
    createdAt: nowLocalISO(),
  };
  state.relaxBooks.push(book);
  emit({ type: 'book:add', book });
  return book;
}

export function updateRelaxBook(bookId, patch = {}, { silent = false } = {}) {
  const list = getRelaxBooks();
  const book = list.find((b) => b.id === bookId);
  if (!book) throw new Error('Book not found.');
  if (patch.title !== undefined) {
    const clean = (patch.title || '').trim();
    if (!clean) throw new Error('Please enter a book title.');
    book.title = clean;
  }
  if (patch.status !== undefined && BOOK_STATUSES.includes(patch.status)) {
    book.status = patch.status;
  }
  if (patch.note !== undefined) {
    book.note = String(patch.note ?? '');
  }
  if (patch.coverTheme !== undefined && BOOK_COVER_THEMES.some((t) => t.id === patch.coverTheme)) {
    book.coverTheme = patch.coverTheme;
  }
  if (silent) {
    persist();
    return book;
  }
  emit({ type: 'book:update', book });
  return book;
}

export function deleteRelaxBook(bookId) {
  const list = getRelaxBooks();
  const idx = list.findIndex((b) => b.id === bookId);
  if (idx === -1) return;
  const [removed] = list.splice(idx, 1);
  emit({ type: 'book:delete', bookId, book: removed });
}

// --- Sample Data & Backup ---

export function loadSampleSemester() {
  const sample = buildSampleSemester(getNextSeq(state));
  state.semesters.push(sample.semester);
  state.subjects.push(...sample.subjects);
  state.units.push(...sample.units);
  state.logs = [...sample.logs, ...state.logs];
  state.settings.activeSemesterId = sample.semester.id;
  state.settings.lastSubjectId = sample.subjects[0].id;
  emit({ type: 'sample:load', semester: sample.semester });
  return sample.semester;
}

export function exportJSON() {
  const payload = {
    ...state,
    version: SCHEMA_VERSION,
  };
  return JSON.stringify(payload, null, 2);
}

export function importValidatedData(validData) {
  state = validData;
  emit({ type: 'data:import' });
}
