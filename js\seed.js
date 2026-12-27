/**
 * Optional sample 3rd-semester neighbourhood using local calendar dates.
 * Starts with 5 houses (5 subjects), each with 5 chapters for the cozy interior!
 * Only loaded when the user clicks "Load sample semester".
 */

import { createId, normalizeUnit } from './schema.js';
import { shiftLocalDays, toLocalDateKey, toLocalISO } from './time.js';

export function buildSampleSemester(startSeq = 1) {
  let seq = startSeq;
  const nextSeq = () => seq++;

  const now = new Date();
  const stampDaysAgo = (daysAgo, hour, minute = 0) => {
    const dt = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - daysAgo,
      hour,
      minute,
      0
    );
    return toLocalISO(dt);
  };
  const examInDays = (days) => toLocalDateKey(shiftLocalDays(days, now));

  const semId = createId('sem');
  const semester = {
    id: semId,
    name: '3rd Semester (Sample)',
    createdAt: stampDaysAgo(10, 10, 0),
  };

  const subjectDefs = [
    {
      name: 'Data Structures',
      colour: 'lavender',
      examDays: 5,
      chapters: ['Stacks & Queues', 'Trees & Traversals', 'Graph Algorithms', 'Hashing & Heaps', 'Sorting & Search'],
    },
    {
      name: 'DBMS',
      colour: 'peach',
      examDays: 9,
      chapters: ['ER Diagrams', 'SQL & Joins', 'Normalization', 'Transactions', 'Indexing'],
    },
    {
      name: 'Operating Systems',
      colour: 'mint',
      examDays: 12,
      chapters: ['CPU Scheduling', 'Memory & Paging', 'Deadlocks', 'File Systems', 'Concurrency'],
    },
    {
      name: 'Discrete Math',
      colour: 'sky',
      examDays: 16,
      chapters: ['Logic & Proofs', 'Sets & Relations', 'Combinatorics', 'Graph Theory', 'Number Theory'],
    },
    {
      name: 'Computer Networks',
      colour: 'butter',
      examDays: 20,
      chapters: ['OSI Model', 'TCP & UDP', 'IP Addressing', 'Routing Basics', 'HTTP & DNS'],
    },
  ];

  const subjects = [];
  const units = [];
  const logs = [];

  subjectDefs.forEach((def, si) => {
    const subId = createId('sub');
    subjects.push({
      id: subId,
      semesterId: semId,
      name: def.name,
      colour: def.colour,
      examDate: examInDays(def.examDays),
      createdAt: stampDaysAgo(10, 10, 5 + si * 5),
    });

    def.chapters.forEach((title, ui) => {
      const unit = normalizeUnit({
        id: createId('unit'),
        subjectId: subId,
        title,
        order: ui,
        statusHistory: [],
      });

      // Seed a cosy mix of sparkling (done), glowing (in_progress) & resting (not_started)
      if (si === 0 && ui === 0) {
        const logId = createId('log');
        const at = stampDaysAgo(2, 18, 30);
        unit.statusHistory.push({ id: createId('sh'), status: 'done', source: 'log', logId, changedAt: at, seq: nextSeq() });
        unit.status = 'done';
        logs.push({ id: logId, semesterId: semId, subjectId: subId, unitId: unit.id, unitTitle: title, minutes: 50, status: 'done', notes: 'Finished stack reversal and circular queue notes.', loggedAt: at });
      } else if (si === 0 && ui === 1) {
        const logId = createId('log');
        const at = stampDaysAgo(1, 16, 15);
        unit.statusHistory.push({ id: createId('sh'), status: 'in_progress', source: 'log', logId, changedAt: at, seq: nextSeq() });
        unit.status = 'in_progress';
        logs.push({ id: logId, semesterId: semId, subjectId: subId, unitId: unit.id, unitTitle: title, minutes: 35, status: 'in_progress', notes: 'Practiced inorder, preorder, and postorder traversal.', loggedAt: at });
      } else if (si === 1 && ui === 0) {
        const logId = createId('log');
        const at = stampDaysAgo(1, 20, 0);
        unit.statusHistory.push({ id: createId('sh'), status: 'done', source: 'log', logId, changedAt: at, seq: nextSeq() });
        unit.status = 'done';
        logs.push({ id: logId, semesterId: semId, subjectId: subId, unitId: unit.id, unitTitle: title, minutes: 40, status: 'done', notes: 'Sketched library ER model and checked cardinalities.', loggedAt: at });
      } else if (si === 2 && ui === 0) {
        unit.statusHistory.push({ id: createId('sh'), status: 'done', source: 'manual', logId: null, changedAt: stampDaysAgo(0, 11, 10), seq: nextSeq() });
        unit.status = 'done';
      } else if (si === 4 && ui === 1) {
        unit.statusHistory.push({ id: createId('sh'), status: 'in_progress', source: 'manual', logId: null, changedAt: stampDaysAgo(0, 15, 20), seq: nextSeq() });
        unit.status = 'in_progress';
      }

      units.push(unit);
    });
  });

  logs.sort((a, b) => (Date.parse(b.loggedAt) || 0) - (Date.parse(a.loggedAt) || 0));

  return { semester, subjects, units, logs };
}
