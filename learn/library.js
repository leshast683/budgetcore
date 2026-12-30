// Library page: reading progress, "Up next" highlight, and topic filters.
import { readLessons } from './progress.js';

const read = readLessons();
const list = document.getElementById('lib-list');
const items = [...list.querySelectorAll('.lib-item')];

// Read status + the first unread lesson (in path order) is "Up next".
items.forEach(li => li.classList.toggle('is-read', read.has(li.dataset.slug)));
const next = items.find(li => !read.has(li.dataset.slug));
if (next) {
  next.classList.add('is-next');
  next.querySelector('.lib-badge-next').textContent = read.size ? 'Up next' : 'Start here';
}

const readCount = items.filter(li => read.has(li.dataset.slug)).length;
if (readCount > 0) {
  document.getElementById('learn-progress-text').textContent = `${readCount} of ${items.length} read`;
  document.getElementById('learn-progress').hidden = false;
  // Let the bar paint at 0 first so the fill animates in.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.getElementById('learn-progress-fill').style.width = `${(readCount / items.length) * 100}%`;
  }));
}

// Topic filters (progressive enhancement: without JS every lesson shows).
const filters = document.getElementById('lib-filters');
const blurb = document.getElementById('lib-filter-blurb');
const chips = [...filters.querySelectorAll('.lib-chip')];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function apply(filter) {
  chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.filter === filter)));
  items.forEach(li => { li.hidden = filter !== 'all' && li.dataset.cat !== filter; });
  const chip = chips.find(c => c.dataset.filter === filter);
  blurb.textContent = filter === 'all' ? '' : chip.title;
}

function select(filter) {
  if (chips.find(c => c.getAttribute('aria-pressed') === 'true')?.dataset.filter === filter) return;
  list.classList.add('is-filtering');
  if (document.startViewTransition && !reduceMotion) document.startViewTransition(() => apply(filter));
  else apply(filter);
  history.replaceState(null, '', filter === 'all' ? location.pathname : `#${filter}`);
}

chips.forEach(c => c.addEventListener('click', () => select(c.dataset.filter)));
filters.hidden = false;

// Deep links like /learn/#strategy open with that topic selected.
const fromHash = location.hash.slice(1);
if (chips.some(c => c.dataset.filter === fromHash && fromHash !== 'all')) {
  list.classList.add('is-filtering');
  apply(fromHash);
}
