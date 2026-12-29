// Lesson pages: tickable action-plan checklist + "read" status.
import { readLessons, setRead, loadChecklist, saveChecklist } from './progress.js';

const article = document.querySelector('.learn-article[data-slug]');
const slug = article?.dataset.slug;

if (slug) {
  // Action plan: turn each step into a checkbox that remembers its state.
  const done = new Set(loadChecklist(slug));
  document.querySelectorAll('ol.checklist > li').forEach((li, i) => {
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.className = 'checklist-box';
    box.checked = done.has(i);
    box.setAttribute('aria-label', `Mark step ${i + 1} done`);
    li.classList.toggle('is-done', box.checked);
    box.addEventListener('change', () => {
      if (box.checked) done.add(i); else done.delete(i);
      li.classList.toggle('is-done', box.checked);
      saveChecklist(slug, [...done].sort((a, b) => a - b));
    });
    li.prepend(box);
  });

  // Read status: a toggle button, plus marked automatically once the
  // reader reaches the end of the lesson.
  const btn = document.getElementById('learn-done-btn');
  const render = () => {
    const isRead = readLessons().has(slug);
    btn.textContent = isRead ? '✓ Lesson read' : 'Mark lesson as read';
    btn.classList.toggle('is-read', isRead);
    btn.setAttribute('aria-pressed', String(isRead));
  };
  btn.hidden = false;
  btn.addEventListener('click', () => { setRead(slug, !readLessons().has(slug)); render(); });
  render();

  const pager = document.querySelector('.learn-pager');
  if (pager && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        setRead(slug, true);
        render();
        io.disconnect();
      }
    });
    io.observe(pager);
  }
}
