// Lesson pages: tickable action-plan checklist + "read" status.
import { readLessons, setRead, loadChecklist, saveChecklist } from './progress.js';

const article = document.querySelector('.learn-article[data-slug]');
const slug = article?.dataset.slug;

if (slug) {
  // Action plan: a stepper with a progress bar. Each step remembers
  // whether it's done (per browser).
  const list = document.querySelector('ol.checklist');
  if (list) {
    const done = new Set(loadChecklist(slug));
    const steps = [...list.children];
    const plan = document.createElement('div');
    plan.className = 'plan';
    plan.innerHTML = `<div class="plan-head"><span class="plan-count" aria-live="polite"></span><span class="plan-bar" aria-hidden="true"><span></span></span></div>
      <p class="plan-done-msg"><span>🎉 Plan complete. Nice work, that's real progress.</span></p>`;
    list.before(plan);
    plan.appendChild(list);
    const count = plan.querySelector('.plan-count');
    const fill = plan.querySelector('.plan-bar span');

    const update = () => {
      count.textContent = `${done.size} of ${steps.length} done`;
      fill.style.width = `${(done.size / steps.length) * 100}%`;
      plan.classList.toggle('is-complete', done.size === steps.length);
    };

    steps.forEach((li, i) => {
      const text = document.createElement('div');
      text.className = 'plan-text';
      text.id = `plan-step-${i + 1}`;
      text.append(...li.childNodes);
      const box = document.createElement('button');
      box.type = 'button';
      box.className = 'plan-check';
      box.setAttribute('role', 'checkbox');
      box.setAttribute('aria-labelledby', text.id);
      box.innerHTML = `${i + 1}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      li.append(box, text);

      const set = (on) => {
        if (on) done.add(i); else done.delete(i);
        li.classList.toggle('is-done', on);
        box.setAttribute('aria-checked', String(on));
      };
      set(done.has(i));
      li.addEventListener('click', (e) => {
        if (e.target.closest('a')) return; // links inside a step still navigate
        set(!done.has(i));
        saveChecklist(slug, [...done].sort((a, b) => a - b));
        update();
      });
    });
    update();
  }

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
