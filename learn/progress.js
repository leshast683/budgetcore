// Per-browser reading progress for /learn/ (no account needed). Storage can
// be unavailable (private mode, blocked site data), so every access is
// guarded and the pages work the same without it.
const READ_KEY = 'bc-learn:read';

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}

export const readLessons = () => new Set(load(READ_KEY, []));

export function setRead(slug, isRead) {
  const read = readLessons();
  if (isRead) read.add(slug); else read.delete(slug);
  save(READ_KEY, [...read]);
}

export const loadChecklist = slug => load(`bc-learn:check:${slug}`, []);
export const saveChecklist = (slug, done) => save(`bc-learn:check:${slug}`, done);
