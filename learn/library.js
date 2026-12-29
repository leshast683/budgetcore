// Library page: show which lessons this browser has read, and path progress.
import { readLessons } from './progress.js';

const read = readLessons();
document.querySelectorAll('[data-slug]').forEach(el => {
  el.classList.toggle('is-read', read.has(el.dataset.slug));
});

const steps = document.querySelectorAll('.learn-path-list > li');
const readCount = [...steps].filter(li => read.has(li.dataset.slug)).length;
if (readCount > 0) {
  document.getElementById('learn-progress-text').textContent = `${readCount} of ${steps.length} read`;
  document.getElementById('learn-progress-fill').style.width = `${(readCount / steps.length) * 100}%`;
  document.getElementById('learn-progress').hidden = false;
}
