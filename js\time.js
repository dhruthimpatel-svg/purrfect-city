/**
 * Local-time helpers for Purrfect City.
 * All diary timestamps, countdowns, and weekly recap windows use local wall-clock time.
 */

function pad2(num) {
  return String(num).padStart(2, '0');
}

/**
 * Format a Date object as an ISO-8601 string in the user's local timezone with offset.
 * Example: 2026-12-26T19:35:04+05:30
 */
export function toLocalISO(date = new Date()) {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());

  // getTimezoneOffset() is minutes behind UTC (e.g. -330 for +05:30)
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const absOffset = Math.abs(offsetMinutes);
  const offHours = pad2(Math.floor(absOffset / 60));
  const offMins = pad2(absOffset % 60);

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${sign}${offHours}:${offMins}`;
}

export function nowLocalISO() {
  return toLocalISO(new Date());
}

/**
 * Return local calendar date key "YYYY-MM-DD" for a Date or date/timestamp string.
 */
export function toLocalDateKey(value = new Date()) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Return a Date shifted by `deltaDays` in local calendar days at local midnight.
 */
export function shiftLocalDays(deltaDays, fromDate = new Date()) {
  return new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate() + deltaDays
  );
}

/**
 * Check whether a string is a valid local calendar date "YYYY-MM-DD".
 */
export function isValidDateKey(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/**
 * Parse "YYYY-MM-DD" strictly as local midnight (never UTC).
 */
export function parseLocalDate(dateStr) {
  if (!isValidDateKey(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Integer local calendar days from today to `dateKey` (0 = today, negative = past).
 */
export function daysUntilLocal(dateKey, now = new Date()) {
  const target = parseLocalDate(dateKey);
  if (!target) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((target.getTime() - today.getTime()) / msPerDay);
}

/**
 * Format a local date key (YYYY-MM-DD) for friendly display.
 */
export function formatLocalDate(dateKey) {
  const dt = parseLocalDate(dateKey);
  if (!dt) return '';
  return dt.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Format a timestamp string for friendly local display.
 */
export function formatLocalDateTime(isoString) {
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return '';
  const datePart = dt.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
  const timePart = dt.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart}, ${timePart}`;
}

/**
 * Format minutes cleanly (e.g. 45m, 1h, 1h 20m).
 */
export function formatMinutes(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
