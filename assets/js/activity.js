/**
 * Activity page — the full Codeforces and GitHub charts, from live data.
 */

import { liveData, buildCalendar, streaks, solveTimes, daysFrom, solvedCount } from './data.js';
import {
  startMotion, waitForLibs, drawIcons, heatmapHover, countUp, revealBatch, keepCounts, boxHover, heatFocus,
} from './motion.js';
import { headerEntrance } from './subpage.js';

/* --------------------------------------------------------------- utils --- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const el = (tag, attrs = {}, children = []) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'style') node.setAttribute('style', v);
    else if (k.startsWith('on')) node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, v);
  }
  for (const child of [].concat(children)) {
    if (child == null) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
};

const icon = name => el('i', { 'data-lucide': name });
const fmt = n => Number(n).toLocaleString('en');

/** Inclusive [start, end] → every index in between; null stays null. */
const range = r => (r ? Array.from({ length: r[1] - r[0] + 1 }, (_, k) => r[0] + k) : null);

/** Colours for the language bar, reused by index so the key always matches. */
const LANG_COLORS = [
  'var(--color-accent)',       // vivid red
  'var(--color-text)',         // near-black
  'var(--color-accent-700)',   // deep red
  'var(--color-neutral-500)',  // mid grey
  'var(--color-accent-400)',   // salmon
  'var(--color-neutral-700)',  // dark grey
];

/* ------------------------------------------------------------- renderers -- */

function renderCodeforces(state) {
  const cf = state.codeforces;
  const handle = cf?.handle ?? state.config.handles.codeforces;
  const profile = `https://codeforces.com/profile/${handle}`;

  $$('[data-cf-profile]').forEach(a => { a.href = profile; });
  $$('[data-cf-handle]').forEach(s => { s.textContent = handle; });

  renderSolvedCalendar(state);
  if (!cf) return;

  const target = state.config.targets;
  $('[data-cf-target]').textContent = `Target: ${target.nextRank} ${target.nextRating}`;

  const best = cf.contests.length ? Math.min(...cf.contests.map(c => c.rank)) : 0;
  const stats = [
    { value: fmt(cf.rating), label: `Current rating · ${cf.rank}` },
    { value: fmt(cf.maxRating), label: `Peak rating · ${cf.maxRank}` },
    { value: fmt(cf.contests.length), label: 'Rated rounds' },
    { value: fmt(target.nextRating), label: `Next target · ${target.nextRank}` },
  ];
  if (best) stats[2] = { value: fmt(best), label: 'Best contest rank' };

  keepCounts($('[data-cf-stats]'), root => root.replaceChildren(
    ...stats.map(s =>
      el('div', { class: 'kv', 'data-reveal': '', 'data-box': '' }, [
        el('div', { class: 'kv__value', 'data-count': '', text: s.value }),
        el('div', { class: 'kv__label', text: s.label }),
      ]),
    ),
  ));

  // Rating trajectory — one bar per rated round, scaled against the next target.
  const ceiling = Math.max(target.nextRating, cf.maxRating * 1.1);
  const bars = $('[data-cf-bars]');
  const labels = $('[data-cf-bar-labels]');
  const columns = `repeat(${Math.max(1, cf.contests.length)}, 1fr)`;
  bars.style.gridTemplateColumns = columns;
  labels.style.gridTemplateColumns = columns;

  bars.replaceChildren(
    ...cf.contests.map((c, i) =>
      el('div', { class: 'bar' }, [
        el('div', { class: 'bar__value', text: fmt(c.newRating) }),
        el('div', {
          class: 'bar__fill',
          'data-grow': '',
          style: `height: calc(${(c.newRating / ceiling) * 100}% - 28px); ` +
                 `background: ${i === cf.contests.length - 1 ? 'var(--color-accent)' : 'var(--color-text)'}`,
          title: `${c.name} — rank ${fmt(c.rank)}, ${c.oldRating} → ${c.newRating}`,
        }),
      ]),
    ),
  );

  labels.replaceChildren(
    ...cf.contests.map(c =>
      el('span', {
        // "Codeforces Round 1114 (Div. 3)" → "Round 1114"
        text: (c.name.match(/Round\s+#?\d+/i) || [c.name])[0].replace('#', ''),
        title: c.name,
      }),
    ),
  );
}

/**
 * Problems solved, last 12 months — every archive problem at its solve time
 * (exact for public submissions, estimated from the submission ID for private
 * groups), plus public accepted problems the archive has not picked up yet.
 */
function renderSolvedCalendar(state) {
  const cf = state.codeforces;
  const box = $$('[data-heat-box]')[0];
  const calendar = buildCalendar(daysFrom(solveTimes(state)), { unit: 'problems' });
  // Streaks follow Codeforces' own profile: a day counts if anything was
  // submitted, accepted or not. cf.anchors holds every submission time
  // (private groups included when the build has a key).
  const activity = buildCalendar(daysFrom((cf?.anchors ?? []).map(([, at]) => at)), { unit: 'submissions' });
  const run = streaks(activity.cells);
  const last = calendar.cells.length - 1;
  const lastMonth = calendar.cells.slice(-30).reduce((a, c) => a + c.count, 0);
  const publicSolves = (cf?.accepted ?? []).filter(a => a.public !== false);
  const publicDays = new Set(Object.keys(daysFrom(publicSolves.map(a => a.at))));

  paintCalendar(box, calendar);
  paintHeatStats(box, calendar, [
    { value: fmt(solvedCount(state)), label: 'Problems solved', focus: 'active' },
    {
      value: fmt(cf?.acceptedCount ?? 0),
      label: 'Accepted on public Codeforces',
      focus: calendar.cells.flatMap((c, i) => (publicDays.has(c.date) ? [i] : [])),
    },
    { value: fmt(calendar.total), label: 'Solved, last 12 months', focus: 'active' },
    { value: fmt(lastMonth), label: 'Solved, last 30 days', focus: range([last - 29, last]) },
    {
      value: `${fmt(run.best)} days`,
      label: 'Longest streak',
      focus: range(run.bestRange),
      readout: (idx, when) => `Longest streak · ${when} · a submission every day`,
    },
    {
      value: `${fmt(run.current)} days`,
      label: 'Current streak',
      focus: range(run.currentRange),
      readout: (idx, when) => `Current streak · ${when} · a submission every day`,
    },
  ]);
}

function renderGitHub(state) {
  const gh = state.github;
  const login = gh?.login ?? state.config.handles.github;

  $$('[data-gh-profile]').forEach(a => { a.href = `https://github.com/${login}`; });
  $$('[data-gh-handle]').forEach(s => { s.textContent = `@${login}`; });

  if (!gh) return;

  $('[data-gh-repo-count]').textContent =
    `${fmt(gh.publicRepos)} public repositor${gh.publicRepos === 1 ? 'y' : 'ies'}`;

  // Language bar — top five by bytes, remainder folded into "Other".
  const top = gh.languages.slice(0, 5);
  const rest = gh.languages.slice(5).reduce((a, l) => a + l.share, 0);
  const slices = rest > 0.001 ? [...top, { name: 'Other', share: rest }] : top;

  $('[data-langs-bar]').replaceChildren(
    ...slices.map((l, i) =>
      el('span', {
        'data-grow-x': '',
        style: `width: ${(l.share * 100).toFixed(2)}%; background: ${LANG_COLORS[i % LANG_COLORS.length]}`,
        title: `${l.name} — ${(l.share * 100).toFixed(1)}%`,
      }),
    ),
  );

  $('[data-langs-key]').replaceChildren(
    ...slices.map((l, i) =>
      el('span', {}, [
        el('i', { style: `background: ${LANG_COLORS[i % LANG_COLORS.length]}` }),
        el('strong', { text: l.name }),
        ` ${(l.share * 100).toFixed(1)}%`,
      ]),
    ),
  );

  const box = $$('[data-heat-box]')[1];
  const calendar = buildCalendar(gh.contributions.days, { unit: 'contributions' });
  const run = streaks(calendar.cells);

  const created = new Set(Object.keys(daysFrom(gh.repos.map(r => Date.parse(r.createdAt) / 1000))));

  paintCalendar(box, calendar);
  paintHeatStats(box, calendar, [
    { value: fmt(gh.contributions.total || calendar.total), label: 'Contributions, past year', focus: 'active' },
    {
      value: fmt(gh.publicRepos),
      label: 'Public repositories',
      focus: calendar.cells.flatMap((c, i) => (created.has(c.date) ? [i] : [])),
      readout: idx => `${idx.length} repositor${idx.length === 1 ? 'y' : 'ies'} created in the last 12 months`,
    },
    { value: fmt(gh.repos.reduce((a, r) => a + r.stars, 0)), label: 'Stars earned' },
    { value: fmt(gh.languages.length), label: 'Languages used' },
    { value: `${fmt(run.best)} days`, label: 'Longest streak', focus: range(run.bestRange) },
    { value: `${fmt(run.current)} days`, label: 'Current streak', focus: range(run.currentRange) },
  ]);
}

/* ------------------------------------------------------------ calendars -- */

function paintCalendar(box, calendar) {
  const months = box.querySelector('[data-heat-months]');
  const grid = box.querySelector('[data-heat]');

  months.replaceChildren(
    ...calendar.months.map(m => el('span', { style: `grid-column: ${m.col} / span 3`, text: m.name })),
  );

  // A live refresh usually covers the same 371 days: recolour the existing
  // cells rather than replace them, so their entrance animation and hover
  // bindings survive the update.
  if (grid.children.length === calendar.cells.length) {
    calendar.cells.forEach((c, i) => {
      const cell = grid.children[i];
      cell.style.background = `var(--h${c.level})`;
      cell.dataset.label = c.label;
      cell.title = c.label;
    });
    return;
  }

  grid.replaceChildren(
    ...calendar.cells.map((c, i) =>
      el('span', {
        // --i staggers the CSS entrance (see .heat-grid in site.css).
        style: `background: var(--h${c.level}); --i: ${i}`,
        'data-label': c.label,
        title: c.label,
      }),
    ),
  );
}

/**
 * The stat row under a heatmap. A stat can carry a `focus` — 'active' (every
 * day with activity) or a list of cell indexes — which hovering it lights up
 * on the calendar (see heatFocus in motion.js), and a `readout(cells, span)`
 * for the line shown meanwhile.
 */
function paintHeatStats(box, calendar, stats) {
  const cells = calendar.cells;
  const toIndexes = focus =>
    focus === 'active' ? cells.flatMap((c, i) => (c.count ? [i] : [])) : focus;
  const span = idx => {
    if (!idx?.length) return 'none in the last 12 months';
    const day = i => new Date(`${cells[i].date}T00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' });
    return idx.length === 1 ? day(idx[0]) : `${day(idx[0])} – ${day(idx[idx.length - 1])}`;
  };

  keepCounts(box.querySelector('[data-heat-stats]'), root => root.replaceChildren(
    ...stats.map(s => {
      const idx = toIndexes(s.focus);
      const node = el('div', { 'data-box': '' }, [
        el('div', { class: 'v', 'data-count': '', text: s.value }),
        el('div', { class: 'k', text: s.label }),
      ]);
      if (idx) {
        node.heatFocus = {
          cells: idx,
          readout: s.readout?.(idx, span(idx)) ??
            (s.focus === 'active'
              ? `${idx.length} active day${idx.length === 1 ? '' : 's'}`
              : `${s.label} · ${span(idx)}`),
        };
      }
      return node;
    }),
  ));
}

/* ---------------------------------------------------------------- boot ---- */

let settle;
const settled = new Promise(resolve => (settle = resolve));

function pageMotion(tools) {
  const { gsap, ScrollTrigger } = tools;
  headerEntrance(tools, settle);

  gsap.from('[data-grow]', {
    scaleY: 0,
    duration: 1.4,
    stagger: 0.18,
    ease: 'expo.out',
    scrollTrigger: { trigger: '[data-chart]', start: 'top 80%' },
  });

  // The calendars' ~740 cells pop in as a CSS animation: a GSAP tween per
  // cell cost ~400ms of main thread at load, which stalled the hero entrance.
  // The animation is dropped once it ends, so the hover tweens' inline
  // transforms are not overridden by its fill.
  gsap.utils.toArray('[data-heat]').forEach(grid =>
    ScrollTrigger.create({
      trigger: grid,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        grid.dataset.shown = 'in';
        setTimeout(() => (grid.dataset.shown = 'done'), 2000);
      },
    }),
  );
}

function paint(state, source) {
  if (!source || source === 'codeforces') renderCodeforces(state);
  if (!source || source === 'github') renderGitHub(state);
  drawIcons();
}

async function main() {
  // Live repaints wait for the header entrance, then re-arm the new nodes.
  const state = await liveData((next, source) => settled.then(() => {
    paint(next, source);
    $$('[data-heat-box]').forEach(heatmapHover);
    revealBatch();
    countUp();
    window.ScrollTrigger?.refresh();
  }));
  paint(state);

  await waitForLibs();
  if (!startMotion({ onContext: pageMotion }).lenis) settle();
  $$('[data-heat-box]').forEach(heatmapHover);
  $$('[data-heat-box]').forEach(heatFocus);
  boxHover('[data-cf-stats], [data-heat-stats]');
}

main().catch(err => {
  console.error('[activity]', err);
  document.documentElement.classList.add('hero-ready');
  settle();
});
