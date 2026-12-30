// Generates the static /learn/ pages (library, lessons, calculator) from
// learn/lessons.mjs + learn/content/<slug>.html. Runs before every
// `vite build` / `vite` (see package.json). Output files are generated —
// edit lessons.mjs / content/*.html / this template, not the output.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { SITE, CATEGORIES, LESSONS, CALCULATOR, PATH } from '../learn/lessons.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LEARN = join(ROOT, 'learn');
const APP_LINK = '/goals.html?mode=investment';

const esc = s => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const bySlug = Object.fromEntries(LESSONS.map(l => [l.slug, l]));
const catById = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));

// Illustrations shown beside specific section headings: on every lesson,
// plus any a lesson adds with `icons` in lessons.mjs.
// Alt text for the coin illustrations (heading icons and app cards).
const ART_ALT = {
  '/learn-banners/common-mistakes-v2.png': 'Coin mascot holding a checklist and pointing at a red X, warning about common mistakes',
  '/learn-banners/where-your-100-goes.png': 'Curious coin mascot holding a $100 bill',
  '/learn-banners/how-much-to-save.png': 'Winking coin mascot pointing at a savings jar filling with coins',
  '/learn-banners/time-and-risk.png': 'Coin mascot holding an hourglass',
  '/learn-banners/simple-vs-compound-v2.png': 'Coin mascot showing a small and a much taller stack of coins growing over time',
  '/learn-banners/two-kinds-of-risk.png': 'Coin mascot pointing at a pie chart of stocks, real estate, gold and other investments',
  '/learn-banners/why-investors-like-them.png': 'Coin mascot giving a thumbs up while holding a clipboard with charts',
  '/learn-banners/what-dca-means.png': 'Coin mascot holding a calendar with checked-off months next to growing coin stacks',
  '/learn-banners/put-into-practice.png': 'Coin mascot holding a tablet with a rising chart next to growing coin stacks',
  '/learn-banners/ready-to-start.png': 'Coin mascot giving a thumbs up with a goals checklist and a savings goals jar',
  '/learn-banners/track-the-real-thing.png': 'Coin mascot holding a calculator and pointing at a growing investment chart',
};
const artAlt = src => ART_ALT[src] || '';

const SHARED_ICONS = { 'common-mistakes': '/learn-banners/common-mistakes-v2.png' };

function readContent(slug, icons = {}) {
  const file = join(LEARN, 'content', `${slug}.html`);
  if (!existsSync(file)) return null;
  const raw = readFileSync(file, 'utf8');
  const m = raw.match(/<!--\s*description:\s*([\s\S]*?)\s*-->/);
  let body = raw.replace(/<!--\s*description:[\s\S]*?-->\s*/, '').trim();
  const words = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

  // "In 30 seconds" header: stopwatch icon + takeaway count.
  body = body.replace(/<p class="tldr-label">In 30 seconds<\/p>/, () => {
    const n = (body.match(/<div class="tldr">[\s\S]*?<\/div>/)?.[0].match(/<li>/g) || []).length;
    return `<div class="tldr-head"><span class="tldr-watch" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="tldr-watch-track" cx="18" cy="20" r="13"/><circle class="tldr-watch-sweep" cx="18" cy="20" r="13"/><path d="M15 3.5h6M18 3.5v3.5M18 20l4.5-5" /></svg></span><p class="tldr-label">In 30 seconds</p>${n ? `<span class="tldr-count">${n} key takeaways</span>` : ''}</div>`;
  });

  // "Common mistakes": each item becomes a card (badge, headline, detail).
  body = body.replace(/<ul class="mistakes">([\s\S]*?)<\/ul>/, (_, list) => {
    let n = 0;
    const items = list.replace(/<li>\s*<strong>([\s\S]*?)<\/strong>\s*([\s\S]*?)<\/li>/g, (__, head, rest) => {
      n += 1;
      return `<li style="--i:${n - 1}"><span class="mk-top"><span class="mk-badge" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg></span><span class="mk-num">Mistake ${String(n).padStart(2, '0')}</span></span><strong class="mk-title">${head}</strong><span class="mk-text">${rest.trim()}</span></li>`;
    });
    return `<ul class="mistakes">${items}</ul>`;
  });

  // Give every <h2> an id and collect them for the "On this page" list.
  const toc = [];
  body = body.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) => {
    const text = inner.replace(/<[^>]+>/g, '').trim();
    const id = text.toLowerCase().replace(/&amp;/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    toc.push({ id, text });
    const icon = icons[id] || SHARED_ICONS[id];
    if (icon) {
      return `<h2 id="${id}" class="learn-h-icon"><img src="${icon}" alt="${esc(artAlt(icon))}" width="64" height="64" loading="lazy" />${inner}</h2>`;
    }
    return `<h2 id="${id}">${inner}</h2>`;
  });

  // FAQ entries (<details><summary>Q</summary>A</details>) → FAQPage data.
  const faq = [...body.matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)]
    .map(([, q, a]) => ({
      q: q.replace(/<[^>]+>/g, '').trim(),
      a: a.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    }));

  // FAQ accordion markup (after the FAQPage data above is extracted).
  body = body.replace(/<div class="faq">([\s\S]*?)<\/div>/, (_, inner) => {
    let n = 0;
    const items = inner.replace(/<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g, (__, q, a) => {
      n += 1;
      return `<details class="faq-item" style="--i:${n - 1}"><summary><span class="faq-q" aria-hidden="true">Q</span><span class="faq-text">${q.trim()}</span><span class="faq-toggle" aria-hidden="true"></span></summary><div class="faq-a">${a.trim()}</div></details>`;
    });
    return `<div class="faq">${items}</div>`;
  });

  // The "On this page" list goes right after the 30-second summary.
  if (toc.length >= 3) {
    const tocHtml = `<nav class="learn-toc" aria-label="On this page"><div class="learn-toc-head"><span class="learn-toc-icon" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M7 5h9M7 10h9M7 15h9"/><circle cx="3.5" cy="5" r="1.2"/><circle cx="3.5" cy="10" r="1.2"/><circle cx="3.5" cy="15" r="1.2"/></svg></span><p class="learn-toc-label">On this page</p><span class="learn-toc-count">${toc.length} sections</span></div><ol>${
      toc.map((t, i) => `<li style="--i:${i}"><a href="#${t.id}"><span class="learn-toc-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="learn-toc-text">${t.text}</span><span class="learn-toc-arrow" aria-hidden="true">→</span></a></li>`).join('')}</ol></nav>`;
    const tldrEnd = body.match(/<div class="tldr">[\s\S]*?<\/ul>\s*<\/div>/);
    body = tldrEnd
      ? body.replace(tldrEnd[0], `${tldrEnd[0]}\n${tocHtml}`)
      : `${tocHtml}\n${body}`;
  }
  return { description: m ? m[1].trim() : '', body, faq, minutes: Math.max(2, Math.round(words / 220)) };
}

// Only lessons whose content exists get published (and linked to).
// Ordered by the "Start here" learning path; step = position in it.
const pathIndex = slug => (PATH.indexOf(slug) + 1 || 999);
const published = LESSONS
  .map(l => ({ ...l, content: readContent(l.slug, l.icons) }))
  .filter(l => l.content)
  .sort((a, b) => pathIndex(a.slug) - pathIndex(b.slug))
  .map((l, i) => ({ ...l, step: i + 1 }));
const isPublished = slug => published.some(l => l.slug === slug);

function head({ title, description, path, jsonLd, image, imageAlt = '', imageSize = [1600, 800], keywords = '', type = 'article' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  ${keywords ? `<meta name="keywords" content="${esc(keywords)}" />\n  ` : ''}<meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${SITE}${path}" />
  <meta property="og:type" content="${type}" />
  <meta property="og:site_name" content="BudgetCore" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${SITE}${path}" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  ${image ? `<meta property="og:image" content="${SITE}${image}" />
  <meta property="og:image:width" content="${imageSize[0]}" />
  <meta property="og:image:height" content="${imageSize[1]}" />
  <meta property="og:image:alt" content="${esc(imageAlt || title)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="${SITE}${image}" />
  <meta name="twitter:image:alt" content="${esc(imageAlt || title)}" />` : '<meta name="twitter:card" content="summary" />'}
  <link rel="icon" type="image/jpeg" sizes="64x64" href="/favicon.jpg" />
  <link rel="apple-touch-icon" sizes="180x180" href="/favicon.jpg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" />
  <link rel="stylesheet" href="/learn/learn.css" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body class="learn">
  <header class="learn-header">
    <div class="learn-wrap learn-header-row">
      <a class="learn-brand" href="/learn/"><img src="/learn-mark.png" alt="BudgetCore logo" width="32" height="32" /><span>BudgetCore <em>Learn</em></span></a>
      <a class="learn-header-cta" href="${APP_LINK}">Open BudgetCore</a>
    </div>
  </header>`;
}

function breadcrumbs(items) {
  return `<nav class="learn-crumbs" aria-label="Breadcrumb"><ol>${items.map((it, i) =>
    i === items.length - 1
      ? `<li aria-current="page">${esc(it.name)}</li>`
      : `<li><a href="${it.path}">${esc(it.name)}</a></li>`).join('')}</ol></nav>`;
}

function breadcrumbLd(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem', position: i + 1, name: it.name, item: `${SITE}${it.path}`,
    })),
  };
}

const footer = `
  <footer class="learn-footer">
    <div class="learn-wrap">
      <p class="learn-disclaimer">BudgetCore Learn is for general education only and isn't financial, investment, or tax advice. Investing involves risk, including possible loss of principal. Consider your own situation or talk to a licensed professional before making decisions.</p>
      <p class="learn-footer-links"><a href="/learn/">All lessons</a> · <a href="/learn/${CALCULATOR.slug}/">Compound interest calculator</a> · <a href="/privacy.html">Privacy</a> · <a href="/support.html">Support</a></p>
    </div>
  </footer>
</body>
</html>
`;

const thumbOf = l => l.banner.replace('/learn-banners/', '/learn-banners/thumbs/');

function lessonCard(l) {
  return `<a class="learn-card${l.banner ? ' has-thumb' : ''}" href="/learn/${l.slug}/" data-slug="${l.slug}">${l.banner ? `
        <img class="learn-card-thumb" src="${thumbOf(l)}" alt="" width="640" height="320" loading="lazy" />` : ''}
        <span class="learn-card-cat">${esc(catById[l.category].title)}<span class="learn-card-done" aria-hidden="true">✓ Read</span></span>
        <span class="learn-card-title">${esc(l.title)}</span>
        <span class="learn-card-text">${esc(l.short)}</span>
        <span class="learn-card-meta">${l.content.minutes} min read <span aria-hidden="true">›</span></span>
      </a>`;
}

function calculatorCard() {
  return `<a class="learn-card learn-card-calc" href="/learn/${CALCULATOR.slug}/">
        <span class="learn-card-cat">Calculator</span>
        <span class="learn-card-title">${esc(CALCULATOR.title)}</span>
        <span class="learn-card-text">${esc(CALCULATOR.short)}</span>
        <span class="learn-card-meta">Try it <span aria-hidden="true">›</span></span>
      </a>`;
}

const appCta = (heading, text, image, artClass = '') => `
      <aside class="learn-app-cta${image ? ' has-art' : ''}${artClass ? ` ${artClass}` : ''}">
        <div class="learn-app-cta-text">
          <h2>${esc(heading)}</h2>
          <p>${esc(text)}</p>
          <a class="learn-btn" href="${APP_LINK}">Track your investments in BudgetCore</a>
        </div>${image ? `
        <img class="learn-app-cta-art" src="${image}" alt="${esc(artAlt(image))}" loading="lazy" />` : ''}
      </aside>`;

function writePage(relPath, html) {
  const out = join(LEARN, relPath);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
}

// ---------- lesson pages ----------
published.forEach((l, i) => {
  const cat = catById[l.category];
  const path = `/learn/${l.slug}/`;
  const crumbs = [
    { name: 'Learn', path: '/learn/' },
    { name: cat.title, path: `/learn/#${cat.id}` },
    { name: l.title, path },
  ];
  const related = l.related.filter(isPublished).map(s => ({ ...bySlug[s], content: readContent(s) }));
  const prev = published[i - 1];
  const next = published[i + 1];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: l.title,
        description: l.content.description,
        mainEntityOfPage: `${SITE}${path}`,
        publisher: { '@type': 'Organization', name: 'BudgetCore', url: SITE },
        articleSection: cat.title,
        inLanguage: 'en-US',
        ...(l.keywords ? { keywords: l.keywords } : {}),
        ...(l.banner ? { image: `${SITE}${l.banner}` } : {}),
      },
      breadcrumbLd(crumbs),
      ...(l.content.faq.length ? [{
        '@type': 'FAQPage',
        mainEntity: l.content.faq.map(f => ({
          '@type': 'Question', name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      }] : []),
    ],
  };

  writePage(`${l.slug}/index.html`, `${head({ title: l.seoTitle || `${l.title} | BudgetCore Learn`, description: l.content.description, path, jsonLd, image: l.banner, imageAlt: l.title, keywords: l.keywords })}
  <main class="learn-wrap learn-main">
    ${breadcrumbs(crumbs)}
    <article class="learn-article" data-slug="${l.slug}">
      <p class="learn-kicker">Lesson ${l.step} of ${published.length} · ${esc(cat.title)} · ${l.content.minutes} min read</p>
      ${l.banner
        ? `<h1 class="visually-hidden">${esc(l.title)}</h1>
      <img class="learn-banner" src="${l.banner}" alt="${esc(l.title)}" width="1600" height="800" fetchpriority="high" />`
        : `<h1>${esc(l.title)}</h1>`}
      ${l.content.body}
      <p class="learn-done-row"><button type="button" class="learn-done-btn" id="learn-done-btn" hidden>Mark lesson as read</button></p>
    </article>
${l.calculator ? `
    <aside class="learn-calc-promo">
      <div>
        <p class="learn-kicker">Try the numbers</p>
        <p class="learn-calc-promo-title">See how your money could grow with the <a href="/learn/${CALCULATOR.slug}/">compound interest calculator</a>.</p>
      </div>
    </aside>` : ''}
    ${appCta('Put it into practice', 'BudgetCore tracks your investments, savings goals, and spending in one place, so you can see your progress as it compounds.', '/learn-banners/put-into-practice.png')}
${related.length ? `
    <section class="learn-related" aria-labelledby="related-h">
      <h2 id="related-h">Keep learning</h2>
      <div class="learn-grid">
      ${related.map(lessonCard).join('\n      ')}
      </div>
    </section>` : ''}

    <nav class="learn-pager" aria-label="More lessons">
      ${prev ? `<a class="learn-pager-prev" href="/learn/${prev.slug}/"><span>Previous lesson</span>${esc(prev.title)}</a>` : '<span></span>'}
      ${next ? `<a class="learn-pager-next" href="/learn/${next.slug}/"><span>Next lesson · ${next.step} of ${published.length}</span>${esc(next.title)}</a>` : `<a class="learn-pager-next" href="/learn/"><span>You finished the path</span>Back to all lessons</a>`}
    </nav>
  </main>
  <script type="module" src="/learn/lesson.js"></script>
${footer}`);
});

// ---------- calculator page ----------
{
  const path = `/learn/${CALCULATOR.slug}/`;
  const crumbs = [
    { name: 'Learn', path: '/learn/' },
    { name: 'Calculators', path: '/learn/#calculators' },
    { name: CALCULATOR.title, path },
  ];
  const related = CALCULATOR.related.filter(isPublished).map(s => published.find(p => p.slug === s));
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: `BudgetCore ${CALCULATOR.title}`,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Any',
        url: `${SITE}${path}`,
        description: CALCULATOR.description,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      breadcrumbLd(crumbs),
    ],
  };
  writePage(`${CALCULATOR.slug}/index.html`, `${head({ title: CALCULATOR.seoTitle, description: CALCULATOR.description, path, jsonLd, image: '/learn-banners/compound-interest-calculator.jpg', imageAlt: CALCULATOR.title, imageSize: [1800, 600], keywords: CALCULATOR.keywords, type: 'website' })}
  <main class="learn-wrap learn-main">
    ${breadcrumbs(crumbs)}
    <article class="learn-article">
      <h1 class="visually-hidden">${esc(CALCULATOR.title)}</h1>
      <img class="learn-banner learn-banner-wide" src="/learn-banners/compound-interest-calculator.jpg" alt="${esc(CALCULATOR.title)}" width="1800" height="600" fetchpriority="high" />
      <p class="lede">Enter a starting amount, how much you'll add each month, an expected yearly return, and how long you'll invest. You'll see what you put in versus what growth added.</p>

      <form class="calc" id="calc" novalidate>
        <label>Starting amount ($)<input type="number" inputmode="decimal" id="calc-initial" min="0" step="100" value="1000" /></label>
        <label>Monthly contribution ($)<input type="number" inputmode="decimal" id="calc-monthly" min="0" step="10" value="200" /></label>
        <label>Expected yearly return (%)<input type="number" inputmode="decimal" id="calc-rate" min="0" max="30" step="0.5" value="7" /></label>
        <label>Years<input type="number" inputmode="numeric" id="calc-years" min="1" max="60" step="1" value="20" /></label>
        <label>Yearly fees (%)<input type="number" inputmode="decimal" id="calc-fee" min="0" max="5" step="0.05" value="0.1" /></label>
      </form>

      <div class="calc-results" aria-live="polite">
        <div class="calc-stat calc-stat-main"><span>Ending balance</span><strong id="calc-total">–</strong></div>
        <div class="calc-stat"><span>You contributed</span><strong id="calc-contrib">–</strong></div>
        <div class="calc-stat"><span>Growth added</span><strong id="calc-growth">–</strong></div>
        <div class="calc-stat"><span>Lost to fees</span><strong id="calc-fees">–</strong></div>
      </div>
      <div class="calc-bar" aria-hidden="true"><span id="calc-bar-contrib"></span></div>
      <p class="calc-legend"><span class="dot dot-contrib"></span>Contributions <span class="dot dot-growth"></span>Growth</p>

      <table class="calc-table">
        <thead><tr><th>Year</th><th>Contributed</th><th>Balance</th></tr></thead>
        <tbody id="calc-rows"></tbody>
      </table>

      <h2>How this calculator works</h2>
      <p>It assumes your return is earned evenly and compounded monthly, contributions are added at the end of each month, and fees are taken out of the return each year. Real markets don't move in a straight line: some years are up a lot, some are down, so treat the result as an illustration rather than a promise.</p>
      <p>To understand why the curve bends upward over time, read <a href="/learn/how-compounding-works/">how compounding works</a>. To see why the fee box matters, read <a href="/learn/expense-ratios/">how small fees add up</a>.</p>
    </article>
    ${appCta('Track the real thing', 'Add your investments in BudgetCore to watch your actual portfolio grow alongside your savings goals.', '/learn-banners/track-the-real-thing.png')}
${related.length ? `
    <section class="learn-related" aria-labelledby="related-h">
      <h2 id="related-h">Related lessons</h2>
      <div class="learn-grid">
      ${related.map(lessonCard).join('\n      ')}
      </div>
    </section>` : ''}
  </main>
  <script type="module" src="/learn/calculator.js"></script>
${footer}`);
}

// ---------- library index ----------
{
  const path = '/learn/';
  const description = 'Free, plain-English investing lessons from BudgetCore: compounding, index funds, diversification, fees, and more, plus a compound interest calculator.';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Learn to Invest',
    description,
    url: `${SITE}${path}`,
    hasPart: published.map(l => ({ '@type': 'Article', headline: l.title, url: `${SITE}/learn/${l.slug}/` })),
  };
  const counts = Object.fromEntries(CATEGORIES.map(c => [c.id, published.filter(l => l.category === c.id).length]));
  const libItem = (l, i) => `<li class="lib-item" data-cat="${l.category}" data-slug="${l.slug}" style="--i:${i};view-transition-name:lib-${l.slug}">
        <a class="lib-card" href="/learn/${l.slug}/">
          <span class="lib-media">${l.banner ? `<img src="${thumbOf(l)}" alt="" width="640" height="320" ${i < 3 ? '' : 'loading="lazy" '}/>` : ''}<span class="lib-step" aria-hidden="true">${l.step}</span></span>
          <span class="lib-body">
            <span class="lib-meta"><span class="lib-cat">${esc(catById[l.category].title)}</span><span class="lib-badge lib-badge-next">Up next</span><span class="lib-badge lib-badge-done">✓ Read</span></span>
            <strong class="lib-title"><span class="visually-hidden">Lesson ${l.step}: </span>${esc(l.title)}</strong>
            <span class="lib-text">${esc(l.short)}</span>
            <span class="lib-foot">${l.content.minutes} min read <span class="lib-arrow" aria-hidden="true">→</span></span>
          </span>
        </a>
      </li>`;
  const totalMin = published.reduce((n, l) => n + l.content.minutes, 0);

  writePage('index.html', `${head({ title: 'Learn to Invest: Free Investing Lessons | BudgetCore', description, path, jsonLd, image: '/learn-banners/learn-library-v2.jpg', imageAlt: 'Learn to Invest: quick, simple lessons to build your confidence', imageSize: [1800, 600], keywords: 'learn to invest, investing for beginners, free investing lessons, how to start investing, investing basics, personal finance education', type: 'website' })}
  <main class="learn-wrap learn-main">
    <section class="learn-hero">
      <h1 class="visually-hidden">Learn to Invest: quick, simple lessons to build your confidence</h1>
      <img class="learn-banner learn-banner-wide" src="/learn-banners/learn-library-v2.jpg" alt="Learn to Invest: quick, simple lessons to build your confidence" width="1800" height="600" fetchpriority="high" />
      <p class="lede">Short, plain-English guides to how investing works: no jargon, no hype. Each lesson has a 30-second summary, a worked example, common mistakes, and a checklist you can act on this week.</p>
    </section>

    <section class="lib" id="start-here" aria-labelledby="h-lessons">
      <div class="lib-head">
        <div>
          <h2 id="h-lessons">All lessons</h2>
          <p class="learn-section-blurb">${published.length} short lessons, about ${totalMin} minutes in total. New to investing? Read them in order; each builds on the last.</p>
        </div>
        <p class="learn-progress" id="learn-progress" hidden><span id="learn-progress-text"></span><span class="learn-progress-bar"><span id="learn-progress-fill"></span></span></p>
      </div>
      <div class="lib-filters" id="lib-filters" role="group" aria-label="Filter lessons by topic" hidden>
        <button type="button" class="lib-chip" data-filter="all" aria-pressed="true">All <span>${published.length}</span></button>
        ${CATEGORIES.filter(c => counts[c.id]).map(c => `<button type="button" class="lib-chip" data-filter="${c.id}" aria-pressed="false" title="${esc(c.blurb)}">${esc(c.title)} <span>${counts[c.id]}</span></button>`).join('\n        ')}
      </div>
      <p class="lib-filter-blurb" id="lib-filter-blurb" aria-live="polite"></p>
      <ol class="lib-list" id="lib-list">
      ${published.map(libItem).join('\n      ')}
      </ol>
    </section>

    <section class="lib-tools" id="calculators" aria-labelledby="h-calculators">
      <h2 id="h-calculators">Run your own numbers</h2>
      <a class="lib-tool" href="/learn/${CALCULATOR.slug}/">
        <span class="lib-tool-icon" aria-hidden="true">%</span>
        <span class="lib-body">
          <strong class="lib-title">${esc(CALCULATOR.title)}</strong>
          <span class="lib-text">${esc(CALCULATOR.short)}</span>
        </span>
        <span class="lib-arrow" aria-hidden="true">→</span>
      </a>
    </section>
    ${appCta('Ready to start?', 'BudgetCore keeps your investments, savings goals, and spending in one place.', '/learn-banners/ready-to-start.png', 'art-sm')}
  </main>
  <script type="module" src="/learn/library.js"></script>
${footer}`);
}

// Lesson map for the app's carousel (investments.js): tip title → URL.
writeFileSync(join(LEARN, 'tip-links.json'), JSON.stringify(
  Object.fromEntries(published.map(l => [l.tip, `/learn/${l.slug}/`])), null, 2) + '\n');

// Sitemap for the whole public site (the app pages need sign-in, so
// they're not listed).
const today = new Date().toISOString().slice(0, 10);
const urls = [
  ['/', '1.0'], ['/privacy.html', '0.3'], ['/support.html', '0.3'],
  ['/learn/', '0.8'], [`/learn/${CALCULATOR.slug}/`, '0.7'],
  ...published.map(l => [`/learn/${l.slug}/`, '0.7']),
];
writeFileSync(join(ROOT, 'public', 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, p]) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod><priority>${p}</priority></url>`).join('\n')}
</urlset>
`);

console.log(`learn: generated library + ${published.length} lesson(s) + calculator`);
