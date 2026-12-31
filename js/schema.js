/**
 * Data schema, defaults, status-history derivation, and strict JSON import validation.
 */

import { isValidDateKey, nowLocalISO } from './time.js';
import { BOOK_COVER_THEMES, BOOK_STATUSES, cloneDefaultBooks } from './city3d/bookData.js';

export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'purrfectCity:v1';

export const UNIT_STATUSES = ['not_started', 'in_progress', 'done'];
export const LOG_STATUSES = ['in_progress', 'done'];
export const STATUS_SOURCES = ['manual', 'log', 'subtopics'];
export const TASK_KINDS = ['test', 'pending'];
export const NOTEBOOK_SECTIONS = ['class_records', 'important_points', 'free_notes'];
const BOOK_THEME_IDS = new Set(BOOK_COVER_THEMES.map((t) => t.id));

export const SUBJECT_COLOURS = [
  { id: 'lavender', label: 'Lavender', hex: '#c8b6ff', dark: '#8d72db' },
  { id: 'peach', label: 'Peach', hex: '#ffccb6', dark: '#d98a6c' },
  { id: 'mint', label: 'Mint', hex: '#b8ebd0', dark: '#5eab85' },
  { id: 'sky', label: 'Sky', hex: '#b6dcfb', dark: '#5e96c7' },
  { id: 'butter', label: 'Butter', hex: '#fff0b3', dark: '#c9a63c' },
  { id: 'blush', label: 'Blush', hex: '#f7c6da', dark: '#c96f95' },
];

const COLOUR_IDS = new Set(SUBJECT_COLOURS.map((c) => c.id));

export const STATUS_LABELS = {
  not_started: 'Not started',
  in_progress: 'In progress',
  done: 'Done',
};

export function createId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createEmptyState() {
  return {
    version: SCHEMA_VERSION,
    settings: {
      activeSemesterId: null,
      lastSubjectId: null,
      skyMode: 'auto',
      hasSeeded: false,
    },
    semesters: [],
    subjects: [],
    units: [],
    logs: [],
    tasks: [],
    notebookEntries: [],
    relaxBooks: cloneDefaultBooks(),
    unlockedCatIds: ['mayor-mochi'],
  };
}

export function getColourMeta(colourId) {
  return SUBJECT_COLOURS.find((c) => c.id === colourId) || SUBJECT_COLOURS[0];
}

/**
 * Sort status history entries chronologically (tie-breaking by `seq`).
 * The last entry determines the unit's current status.
 */
export function sortStatusHistory(history) {
  return [...history].sort((a, b) => {
    const tA = Date.parse(a.changedAt) || 0;
    const tB = Date.parse(b.changedAt) || 0;
    if (tA !== tB) return tA - tB;
    return (a.seq || 0) - (b.seq || 0);
  });
}

export function deriveUnitStatus(statusHistory) {
  if (!Array.isArray(statusHistory) || statusHistory.length === 0) {
    return 'not_started';
  }
  const sorted = sortStatusHistory(statusHistory);
  const latest = sorted[sorted.length - 1];
  return UNIT_STATUSES.includes(latest.status) ? latest.status : 'not_started';
}

export function getLatestStatusEntry(statusHistory) {
  if (!Array.isArray(statusHistory) || statusHistory.length === 0) return null;
  const sorted = sortStatusHistory(statusHistory);
  return sorted[sorted.length - 1];
}

export function getNextSeq(state) {
  let maxSeq = 0;
  for (const unit of state.units) {
    if (!Array.isArray(unit.statusHistory)) continue;
    for (const entry of unit.statusHistory) {
      if (typeof entry.seq === 'number' && entry.seq > maxSeq) {
        maxSeq = entry.seq;
      }
    }
  }
  return maxSeq + 1;
}

export function normalizeUnit(unit) {
  const history = Array.isArray(unit.statusHistory) ? unit.statusHistory : [];
  const subtopics = Array.isArray(unit.subtopics) ? unit.subtopics : [];
  return {
    ...unit,
    statusHistory: history,
    subtopics,
    status: deriveUnitStatus(history),
  };
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidTimestamp(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

/**
 * Strictly validate an imported JSON object before replacing app state.
 * Returns { ok: true, data, summary } or { ok: false, error }.
 */
export function validateImportData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Backup file must contain a JSON object.' };
  }

  if (raw.version !== SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported backup version (${String(raw.version)}). Expected version ${SCHEMA_VERSION}.`,
    };
  }

  const requiredArrays = ['semesters', 'subjects', 'units', 'logs'];
  for (const key of requiredArrays) {
    if (!Array.isArray(raw[key])) {
      return { ok: false, error: `Missing or invalid "${key}" list in backup file.` };
    }
  }

  const semesterIds = new Set();
  const semesters = [];
  for (let i = 0; i < raw.semesters.length; i++) {
    const s = raw.semesters[i];
    if (!s || typeof s !== 'object' || !isNonEmptyString(s.id) || !isNonEmptyString(s.name)) {
      return { ok: false, error: `Semester #${i + 1} is missing an id or name.` };
    }
    if (semesterIds.has(s.id)) {
      return { ok: false, error: `Duplicate semester id "${s.id}".` };
    }
    if (s.createdAt && !isValidTimestamp(s.createdAt)) {
      return { ok: false, error: `Semester "${s.name}" has an invalid createdAt timestamp.` };
    }
    semesterIds.add(s.id);
    semesters.push({
      id: s.id,
      name: s.name.trim(),
      createdAt: s.createdAt || nowLocalISO(),
    });
  }

  const subjectIds = new Set();
  const subjects = [];
  for (let i = 0; i < raw.subjects.length; i++) {
    const sub = raw.subjects[i];
    if (!sub || typeof sub !== 'object' || !isNonEmptyString(sub.id) || !isNonEmptyString(sub.name)) {
      return { ok: false, error: `Subject #${i + 1} is missing an id or name.` };
    }
    if (subjectIds.has(sub.id)) {
      return { ok: false, error: `Duplicate subject id "${sub.id}".` };
    }
    if (!semesterIds.has(sub.semesterId)) {
      return { ok: false, error: `Subject "${sub.name}" points to a missing semester.` };
    }
    if (sub.colour && !COLOUR_IDS.has(sub.colour)) {
      return { ok: false, error: `Subject "${sub.name}" has an unknown colour "${sub.colour}".` };
    }
    if (sub.examDate !== null && sub.examDate !== undefined && sub.examDate !== '') {
      if (!isValidDateKey(sub.examDate)) {
        return { ok: false, error: `Subject "${sub.name}" has an invalid exam date "${sub.examDate}".` };
      }
    }
    subjectIds.add(sub.id);
    subjects.push({
      id: sub.id,
      semesterId: sub.semesterId,
      name: sub.name.trim(),
      catName: typeof sub.catName === 'string' && sub.catName.trim() ? sub.catName.trim() : null,
      colour: sub.colour && COLOUR_IDS.has(sub.colour) ? sub.colour : 'lavender',
      examDate: sub.examDate ? sub.examDate : null,
      createdAt: isValidTimestamp(sub.createdAt) ? sub.createdAt : nowLocalISO(),
    });
  }

  const unitIds = new Set();
  const units = [];
  for (let i = 0; i < raw.units.length; i++) {
    const u = raw.units[i];
    if (!u || typeof u !== 'object' || !isNonEmptyString(u.id) || !isNonEmptyString(u.title)) {
      return { ok: false, error: `Unit #${i + 1} is missing an id or title.` };
    }
    if (unitIds.has(u.id)) {
      return { ok: false, error: `Duplicate unit id "${u.id}".` };
    }
    if (!subjectIds.has(u.subjectId)) {
      return { ok: false, error: `Unit "${u.title}" points to a missing subject.` };
    }
    if (u.status && !UNIT_STATUSES.includes(u.status)) {
      return { ok: false, error: `Unit "${u.title}" has an invalid status "${u.status}".` };
    }

    let statusHistory = [];
    if (u.statusHistory !== undefined) {
      if (!Array.isArray(u.statusHistory)) {
        return { ok: false, error: `Unit "${u.title}" has an invalid statusHistory.` };
      }
      for (const entry of u.statusHistory) {
        if (
          !entry ||
          typeof entry !== 'object' ||
          !isNonEmptyString(entry.id) ||
          !UNIT_STATUSES.includes(entry.status) ||
          !STATUS_SOURCES.includes(entry.source) ||
          !isValidTimestamp(entry.changedAt)
        ) {
          return { ok: false, error: `Unit "${u.title}" contains a malformed statusHistory entry.` };
        }
        statusHistory.push({
          id: entry.id,
          status: entry.status,
          source: entry.source,
          logId: entry.source === 'log' && isNonEmptyString(entry.logId) ? entry.logId : null,
          changedAt: entry.changedAt,
          seq: typeof entry.seq === 'number' && Number.isFinite(entry.seq) ? entry.seq : 0,
        });
      }
    }

    // Optional `subtopics` array on each unit (defaults cleanly to [] for older backups!)
    const subtopicIds = new Set();
    const subtopics = [];
    if (u.subtopics !== undefined) {
      if (!Array.isArray(u.subtopics)) {
        return { ok: false, error: `Unit "${u.title}" has an invalid subtopics list.` };
      }
      for (const st of u.subtopics) {
        if (!st || typeof st !== 'object' || !isNonEmptyString(st.id) || !isNonEmptyString(st.title)) {
          return { ok: false, error: `Unit "${u.title}" contains a malformed subtopic.` };
        }
        if (subtopicIds.has(st.id)) {
          return { ok: false, error: `Duplicate subtopic id "${st.id}" in unit "${u.title}".` };
        }
        subtopicIds.add(st.id);
        subtopics.push({
          id: st.id,
          title: st.title.trim(),
          done: Boolean(st.done),
          createdAt: isValidTimestamp(st.createdAt) ? st.createdAt : nowLocalISO(),
        });
      }
    }

    unitIds.add(u.id);
    units.push(
      normalizeUnit({
        id: u.id,
        subjectId: u.subjectId,
        title: u.title.trim(),
        order: typeof u.order === 'number' && Number.isFinite(u.order) ? u.order : i,
        statusHistory,
        subtopics,
      })
    );
  }

  const logIds = new Set();
  const logs = [];
  let totalMinutes = 0;
  for (let i = 0; i < raw.logs.length; i++) {
    const l = raw.logs[i];
    if (!l || typeof l !== 'object' || !isNonEmptyString(l.id)) {
      return { ok: false, error: `Log #${i + 1} is missing an id.` };
    }
    if (logIds.has(l.id)) {
      return { ok: false, error: `Duplicate log id "${l.id}".` };
    }
    if (!semesterIds.has(l.semesterId) || !subjectIds.has(l.subjectId)) {
      return { ok: false, error: `Log #${i + 1} points to a missing semester or subject.` };
    }
    if (l.unitId !== null && l.unitId !== undefined && !unitIds.has(l.unitId)) {
      return { ok: false, error: `Log #${i + 1} points to a missing unit.` };
    }
    const mins = Number(l.minutes);
    if (!Number.isFinite(mins) || mins < 1 || mins > 1440) {
      return { ok: false, error: `Log #${i + 1} must have minutes between 1 and 1440.` };
    }
    if (!LOG_STATUSES.includes(l.status)) {
      return { ok: false, error: `Log #${i + 1} has an invalid status "${l.status}".` };
    }
    if (!isValidTimestamp(l.loggedAt)) {
      return { ok: false, error: `Log #${i + 1} has an invalid loggedAt timestamp.` };
    }
    logIds.add(l.id);
    totalMinutes += Math.round(mins);
    logs.push({
      id: l.id,
      semesterId: l.semesterId,
      subjectId: l.subjectId,
      unitId: l.unitId || null,
      unitTitle: typeof l.unitTitle === 'string' ? l.unitTitle.trim() : '',
      minutes: Math.round(mins),
      status: l.status,
      notes: typeof l.notes === 'string' ? l.notes.trim() : '',
      loggedAt: l.loggedAt,
    });
  }

  const rawSettings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const activeSemesterId = semesterIds.has(rawSettings.activeSemesterId)
    ? rawSettings.activeSemesterId
    : semesters[0]?.id || null;
  const lastSubjectId = subjectIds.has(rawSettings.lastSubjectId)
    ? rawSettings.lastSubjectId
    : null;
  const skyMode = ['auto', 'day', 'night'].includes(rawSettings.skyMode)
    ? rawSettings.skyMode
    : 'auto';
  const hasSeeded = Boolean(rawSettings.hasSeeded);

  const unlockedCatIds = Array.isArray(raw.unlockedCatIds)
    ? Array.from(new Set(['mayor-mochi', ...raw.unlockedCatIds.filter(isNonEmptyString)]))
    : ['mayor-mochi'];

  // Optional `tasks` array (defaults cleanly to [] for older v1 backups!)
  const taskIds = new Set();
  const tasks = [];
  if (raw.tasks !== undefined) {
    if (!Array.isArray(raw.tasks)) {
      return { ok: false, error: 'Invalid "tasks" list in backup file.' };
    }
    for (let i = 0; i < raw.tasks.length; i++) {
      const t = raw.tasks[i];
      if (!t || typeof t !== 'object' || !isNonEmptyString(t.id) || !isNonEmptyString(t.title)) {
        return { ok: false, error: `Checklist item #${i + 1} is missing an id or title.` };
      }
      if (taskIds.has(t.id)) {
        return { ok: false, error: `Duplicate checklist item id "${t.id}".` };
      }
      if (!semesterIds.has(t.semesterId)) {
        return { ok: false, error: `Checklist item "${t.title}" points to a missing semester.` };
      }
      if (!TASK_KINDS.includes(t.kind)) {
        return { ok: false, error: `Checklist item "${t.title}" has an invalid kind "${t.kind}".` };
      }
      if (t.subjectId !== null && t.subjectId !== undefined && !subjectIds.has(t.subjectId)) {
        return { ok: false, error: `Checklist item "${t.title}" points to a missing subject.` };
      }
      if (t.dueDate !== null && t.dueDate !== undefined && t.dueDate !== '' && !isValidDateKey(t.dueDate)) {
        return { ok: false, error: `Checklist item "${t.title}" has an invalid due date "${t.dueDate}".` };
      }
      taskIds.add(t.id);
      tasks.push({
        id: t.id,
        semesterId: t.semesterId,
        subjectId: t.subjectId || null,
        kind: t.kind,
        title: t.title.trim(),
        dueDate: t.dueDate ? t.dueDate : null,
        note: typeof t.note === 'string' ? t.note.trim() : '',
        done: Boolean(t.done),
        completedAt: isValidTimestamp(t.completedAt) ? t.completedAt : null,
        createdAt: isValidTimestamp(t.createdAt) ? t.createdAt : nowLocalISO(),
      });
    }
  }

  // Optional `notebookEntries` array (defaults cleanly to [] for older v1 backups!)
  const noteIds = new Set();
  const notebookEntries = [];
  if (raw.notebookEntries !== undefined) {
    if (!Array.isArray(raw.notebookEntries)) {
      return { ok: false, error: 'Invalid "notebookEntries" list in backup file.' };
    }
    for (let i = 0; i < raw.notebookEntries.length; i++) {
      const n = raw.notebookEntries[i];
      if (!n || typeof n !== 'object' || !isNonEmptyString(n.id) || !isNonEmptyString(n.title)) {
        return { ok: false, error: `Notebook entry #${i + 1} is missing an id or title.` };
      }
      if (noteIds.has(n.id)) {
        return { ok: false, error: `Duplicate notebook entry id "${n.id}".` };
      }
      if (!semesterIds.has(n.semesterId) || !subjectIds.has(n.subjectId)) {
        return { ok: false, error: `Notebook entry "${n.title}" points to a missing semester or subject.` };
      }
      if (!NOTEBOOK_SECTIONS.includes(n.section)) {
        return { ok: false, error: `Notebook entry "${n.title}" has an unknown section "${n.section}".` };
      }
      noteIds.add(n.id);
      notebookEntries.push({
        id: n.id,
        semesterId: n.semesterId,
        subjectId: n.subjectId,
        section: n.section,
        title: n.title.trim(),
        body: typeof n.body === 'string' ? n.body.trim() : '',
        createdAt: isValidTimestamp(n.createdAt) ? n.createdAt : nowLocalISO(),
        updatedAt: isValidTimestamp(n.updatedAt) ? n.updatedAt : nowLocalISO(),
      });
    }
  }

  // Optional `relaxBooks` array (seeds the 8 K-drama books for older v1 backups!)
  let relaxBooks = [];
  if (raw.relaxBooks === undefined) {
    relaxBooks = cloneDefaultBooks();
  } else {
    if (!Array.isArray(raw.relaxBooks)) {
      return { ok: false, error: 'Invalid "relaxBooks" list in backup file.' };
    }
    const bookIds = new Set();
    for (let i = 0; i < raw.relaxBooks.length; i++) {
      const b = raw.relaxBooks[i];
      if (!b || typeof b !== 'object' || !isNonEmptyString(b.id) || !isNonEmptyString(b.title)) {
        return { ok: false, error: `Book #${i + 1} is missing an id or title.` };
      }
      if (bookIds.has(b.id)) {
        return { ok: false, error: `Duplicate book id "${b.id}".` };
      }
      const status = BOOK_STATUSES.includes(b.status) ? b.status : 'to_watch';
      const coverTheme = BOOK_THEME_IDS.has(b.coverTheme) ? b.coverTheme : 'sage';
      bookIds.add(b.id);
      relaxBooks.push({
        id: b.id,
        title: b.title.trim(),
        status,
        note: typeof b.note === 'string' ? b.note : '',
        coverTheme,
        createdAt: isValidTimestamp(b.createdAt) ? b.createdAt : nowLocalISO(),
      });
    }
  }

  const data = {
    version: SCHEMA_VERSION,
    settings: { activeSemesterId, lastSubjectId, skyMode, hasSeeded },
    semesters,
    subjects,
    units,
    logs,
    tasks,
    notebookEntries,
    relaxBooks,
    unlockedCatIds,
  };

  return {
    ok: true,
    data,
    summary: {
      semesters: semesters.length,
      subjects: subjects.length,
      units: units.length,
      logs: logs.length,
      tasks: tasks.length,
      notebookEntries: notebookEntries.length,
      relaxBooks: relaxBooks.length,
      totalMinutes,
    },
  };
}
