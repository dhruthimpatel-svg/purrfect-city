/**
 * Shared K-Drama Bookstore metadata:
 * - The 8 default beloved K-drama titles with original procedural cover themes
 * - Status definitions (to_watch, watching, watched)
 * - Cover palette options for custom user-added books
 */

export const BOOK_STATUSES = ['to_watch', 'watching', 'watched'];

export const BOOK_STATUS_LABELS = {
  to_watch: 'To watch',
  watching: 'Watching',
  watched: 'Watched',
};

export const BOOK_STATUS_BADGE_COLORS = {
  to_watch: { bg: '#f2e8da', border: '#c4b099', text: '#6a5543' },
  watching: { bg: '#fff0bd', border: '#dfae46', text: '#7d5614' },
  watched: { bg: '#d7f0de', border: '#5fa476', text: '#265c3a' },
};

export const BOOK_COVER_THEMES = [
  { id: 'cloy', label: 'Alpine Night', bg: '#2f486d', accent: '#f7b2c4' },
  { id: 'woo', label: 'Ocean Whale', bg: '#4a8fa8', accent: '#ffe8a8' },
  { id: 'tangerine', label: 'Jeju Tangerine', bg: '#ee9b4d', accent: '#fff4d4' },
  { id: 'runner', label: 'Yellow Umbrella', bg: '#e99eb8', accent: '#ffe26a' },
  { id: 'samdalri', label: 'Coastal Breeze', bg: '#5bb1ab', accent: '#fff6e8' },
  { id: 'sunshine', label: 'Morning Sun', bg: '#f2cb68', accent: '#ffffff' },
  { id: 'yumi', label: 'Pastel Cells', bg: '#e08398', accent: '#ffe2ec' },
  { id: 'bof', label: 'Twilight Blossoms', bg: '#745391', accent: '#f8c8dc' },
  { id: 'sage', label: 'Matcha Garden', bg: '#79a882', accent: '#f4f8e8' },
  { id: 'berry', label: 'Berry Tea', bg: '#b25e79', accent: '#ffdce6' },
];

export const DEFAULT_RELAX_BOOKS = [
  {
    id: 'book-cloy',
    title: 'Crash Landing on You',
    status: 'to_watch',
    note: '',
    coverTheme: 'cloy',
    createdAt: '2026-01-01T12:00:00+05:30',
  },
  {
    id: 'book-woo',
    title: 'Extraordinary Attorney Woo',
    status: 'to_watch',
    note: '',
    coverTheme: 'woo',
    createdAt: '2026-01-02T12:00:00+05:30',
  },
  {
    id: 'book-tangerines',
    title: 'When Life Gives You Tangerines',
    status: 'to_watch',
    note: '',
    coverTheme: 'tangerine',
    createdAt: '2026-01-03T12:00:00+05:30',
  },
  {
    id: 'book-runner',
    title: 'Lovely Runner',
    status: 'to_watch',
    note: '',
    coverTheme: 'runner',
    createdAt: '2026-01-04T12:00:00+05:30',
  },
  {
    id: 'book-samdalri',
    title: 'Welcome to Samdal-ri',
    status: 'to_watch',
    note: '',
    coverTheme: 'samdalri',
    createdAt: '2026-01-05T12:00:00+05:30',
  },
  {
    id: 'book-sunshine',
    title: 'Daily Dose of Sunshine',
    status: 'to_watch',
    note: '',
    coverTheme: 'sunshine',
    createdAt: '2026-01-06T12:00:00+05:30',
  },
  {
    id: 'book-yumi',
    title: "Yumi's Cells",
    status: 'to_watch',
    note: '',
    coverTheme: 'yumi',
    createdAt: '2026-01-07T12:00:00+05:30',
  },
  {
    id: 'book-bof',
    title: 'Boys Over Flowers',
    status: 'to_watch',
    note: '',
    coverTheme: 'bof',
    createdAt: '2026-01-08T12:00:00+05:30',
  },
];

export function cloneDefaultBooks() {
  return DEFAULT_RELAX_BOOKS.map((b) => ({ ...b }));
}

export function getBookThemeMeta(themeId) {
  return BOOK_COVER_THEMES.find((t) => t.id === themeId) || BOOK_COVER_THEMES[0];
}
