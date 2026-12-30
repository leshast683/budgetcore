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

// "In 30 seconds": play the takeaways like stories, ~10s each, with the
// stopwatch tracking the full 30 seconds. Hover/focus pauses, tapping a
// card jumps to it. Skipped for reduced motion (static cards remain).
const tldr = document.querySelector('.tldr');
const takeaways = tldr ? [...tldr.querySelectorAll('li')] : [];
if (tldr && takeaways.length > 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const TOTAL = 30000;
  const per = TOTAL / takeaways.length;
  const head = tldr.querySelector('.tldr-head');
  const segs = document.createElement('div');
  segs.className = 'tldr-segs';
  segs.setAttribute('aria-hidden', 'true');
  segs.innerHTML = takeaways.map(() => '<span class="tldr-seg"><span></span></span>').join('');
  head.after(segs);
  const fills = [...segs.querySelectorAll('.tldr-seg > span')];

  const wrap = document.createElement('div');
  wrap.className = 'tldr-ctl-wrap';
  wrap.innerHTML = '<span class="tldr-time" aria-hidden="true">0:30</span><button type="button" class="tldr-ctl"></button>';
  head.append(wrap);
  const timeEl = wrap.querySelector('.tldr-time');
  const ctl = wrap.querySelector('.tldr-ctl');

  let elapsed = 0, last = 0, playing = false, hovering = false, raf = 0;
  tldr.classList.add('is-player');

  const render = () => {
    const active = Math.min(takeaways.length - 1, Math.floor(elapsed / per));
    const done = elapsed >= TOTAL;
    takeaways.forEach((li, i) => li.classList.toggle('is-active', !done && i === active));
    fills.forEach((f, i) => { f.style.width = `${Math.max(0, Math.min(1, (elapsed - i * per) / per)) * 100}%`; });
    tldr.style.setProperty('--p', String(Math.min(1, elapsed / TOTAL)));
    tldr.classList.toggle('is-running', !done && elapsed > 0);
    tldr.classList.toggle('is-done', done);
    const left = Math.ceil(Math.max(0, TOTAL - elapsed) / 1000);
    timeEl.textContent = done ? 'Done ✓' : `0:${String(left).padStart(2, '0')}`;
    ctl.textContent = done ? '↻ Replay' : (playing ? '❚❚ Pause' : '▶ Play');
    ctl.setAttribute('aria-label', done ? 'Replay takeaways' : (playing ? 'Pause takeaways' : 'Play takeaways'));
  };

  const tick = (now) => {
    const dt = Math.min(100, now - last); // tab switches don't jump ahead
    last = now;
    if (playing && !hovering) elapsed = Math.min(TOTAL, elapsed + dt);
    render();
    if (elapsed >= TOTAL) { playing = false; render(); return; }
    raf = requestAnimationFrame(tick);
  };
  const play = () => {
    if (elapsed >= TOTAL) elapsed = 0;
    playing = true; last = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  };
  const pause = () => { playing = false; render(); };

  ctl.addEventListener('click', () => (playing && elapsed < TOTAL ? pause() : play()));
  takeaways.forEach((li, i) => {
    li.tabIndex = 0;
    const jump = () => { elapsed = i * per + 1; render(); if (!playing) play(); };
    li.addEventListener('click', (e) => { if (!e.target.closest('a')) jump(); });
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jump(); } });
  });
  tldr.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hovering = true; });
  tldr.addEventListener('pointerleave', () => { hovering = false; });

  render();
  // Start once the panel is actually on screen.
  const io = new IntersectionObserver((entries) => {
    if (entries.some(en => en.isIntersecting)) { io.disconnect(); setTimeout(play, 600); }
  }, { threshold: 0.6 });
  io.observe(tldr);
}

// Common mistakes: cards rise in as they scroll into view.
const mistakes = document.querySelector('ul.mistakes');
if (mistakes && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  mistakes.classList.add('will-animate');
  const mio = new IntersectionObserver((entries) => {
    if (entries.some(e => e.isIntersecting)) { mistakes.classList.add('is-in'); mio.disconnect(); }
  }, { threshold: 0.15 });
  mio.observe(mistakes);
}

// FAQ: smooth open/close and an "Expand all" toggle.
const faqItems = [...document.querySelectorAll('.faq-item')];
if (faqItems.length) {
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const allBtn = document.querySelector('.faq-all');
  const syncAll = () => {
    const allOpen = faqItems.every(d => d.open);
    allBtn.textContent = allOpen ? 'Collapse all' : 'Expand all';
  };
  const setOpen = (d, open) => {
    if (d.open === open) return;
    const panel = d.querySelector('.faq-a');
    if (!smooth || !panel.animate) { d.open = open; syncAll(); return; }
    d.getAnimations?.().forEach(a => a.cancel());
    if (open) {
      d.open = true;
      const h = panel.scrollHeight;
      panel.animate([{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
    } else {
      const h = panel.scrollHeight;
      const anim = panel.animate([{ height: `${h}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 240, easing: 'ease-in' });
      anim.onfinish = () => { d.open = false; syncAll(); };
    }
    syncAll();
  };
  faqItems.forEach(d => {
    d.querySelector('summary').addEventListener('click', (e) => { e.preventDefault(); setOpen(d, !d.open); });
  });
  allBtn.hidden = false;
  allBtn.addEventListener('click', () => {
    const open = !faqItems.every(d => d.open);
    faqItems.forEach(d => setOpen(d, open));
  });
  syncAll();
}

