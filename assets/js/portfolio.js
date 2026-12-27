/**
 * Portfolio page — renders every figure from live Codeforces + GitHub data,
 * then hands the finished DOM to the shared GSAP/Lenis motion engine.
 */

import { liveData, solvedCount } from './data.js';
import {
  startMotion, waitForLibs, drawIcons, countUp, revealBatch, keepCounts, reducedMotion,
} from './motion.js';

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

/* --------------------------------------------------- static page content -- */

const MARQUEE = [
  'C++', 'Omarchy', 'Java', 'Vesktop', 'Python',
  'JavaScript', 'Vencord', 'Codeforces',
];

/* ------------------------------------------------------------- renderers -- */

/** The live numbers, as a sentence. */
function renderStats(state) {
  const cf = state.codeforces;
  const count = n => el('span', { 'data-count': '', text: fmt(n) });

  keepCounts($('[data-stats]'), root => root.replaceChildren(...[
    'Since October 2025 I’ve solved ', count(solvedCount(state)), ' problems on Codeforces in C++',
    ...(cf ? [', with a peak rating of ', count(cf.maxRating)] : []),
    '. My code is public: ', count(state.github?.publicRepos ?? 0), ' repositories on GitHub, and every solution I get accepted.',
  ]));
}

/**
 * One sheet per featured project: a looping recording of it at work, what it
 * is, and what it does. The sheets stick under one another as the page scrolls
 * (site.css), leaving each name showing as a tab. site.config.json picks them (featuredRepos, in
 * order) and describes them (projects); anything it leaves out falls back to
 * what GitHub says about the repository.
 */
function renderProjects(state) {
  const gh = state.github;
  if (!gh) return;

  const details = state.config.projects ?? {};
  const byName = new Map(gh.repos.map(r => [r.name.toLowerCase(), r]));
  const repos = (state.config.featuredRepos ?? [])
    .map(name => byName.get(name.toLowerCase()))
    .filter(Boolean);

  // Live data repaints this section. If nothing shown here changed, keep the
  // nodes so the recordings do not restart.
  const list = $('[data-projects]');
  const key = JSON.stringify(repos.map(r => [r.name, r.url, r.description]));
  if (list.dataset.key === key) return;
  list.dataset.key = key;

  list.replaceChildren(
    ...repos.flatMap((r, i) => {
      const p = details[r.name.toLowerCase()] ?? {};
      const title = p.title ?? r.name;
      const id = p.page?.replace('.html', '') ?? r.name.toLowerCase();

      return [
        // Marks where the sheet starts: once stuck, the sheet itself no longer
        // says, so links aim at this instead.
        el('span', { id, class: 'sheet-mark', style: `--i: ${i}` }),
        el('article', { class: 'sheet', style: `--i: ${i}` }, [
          el('header', { class: 'sheet__tab', 'data-tab': (i % 3) + 1 }, [
            el('h2', {}, [el('a', { href: `#${id}`, text: title })]),
            el('p', { text: p.kind ?? r.language ?? 'Repository' }),
          ]),
          el('div', { class: 'sheet__body' }, [
            p.demo && el('figure', { class: 'sheet__demo', 'data-reveal': '' }, [
              el('picture', {}, [
                // A still frame for visitors who ask for less motion.
                el('source', { media: '(prefers-reduced-motion: reduce)', srcset: `${p.demo}.webp` }),
                // loading comes before src, or the browser starts fetching at once.
                el('img', { loading: 'lazy', decoding: 'async', width: 960, height: 600, alt: p.alt ?? '', src: `${p.demo}.gif` }),
              ]),
            ]),
            el('div', { class: 'sheet__copy', 'data-reveal': '' }, [
              el('p', { class: 'sheet__lead', text: p.description ?? r.description ?? '' }),
              p.does && el('ul', {}, p.does.map(t => el('li', { text: t }))),
              el('div', { class: 'hero__links' }, [
                p.page && el('a', { href: p.page, text: `Open ${title}` }),
                el('a', { href: r.url, target: '_blank', rel: 'noopener', 'aria-label': `${title} on GitHub`, text: 'GitHub' }),
              ]),
            ]),
          ]),
        ]),
      ];
    }),
  );
}

function renderContacts(state) {
  const { identity, handles } = state.config;
  const contacts = [
    { label: 'GitHub', url: `https://github.com/${handles.github}` },
    { label: 'Codeforces', url: `https://codeforces.com/profile/${handles.codeforces}` },
    { label: 'LinkedIn', url: identity.linkedin },
  ];

  $('[data-contacts]').replaceChildren(
    ...contacts.map(c =>
      el('a', { class: 'contact-item', href: c.url, 'data-reveal': '', target: '_blank', rel: 'noopener', text: c.label }),
    ),
  );
}

function renderMarquee() {
  const track = $('[data-marquee]');
  // Two identical halves so the -50% loop is seamless.
  const half = MARQUEE.map(m => el('span', { class: 'marquee__item', text: m }));
  track.replaceChildren(...half, ...half.map(n => n.cloneNode(true)));
}

/* -------------------------------------------------------------- freshness -- */

function renderFreshness(state) {
  const stamp = state.refreshedAt ?? state.generatedAt;
  if (!stamp) return;
  const when = new Date(stamp);
  $('[data-freshness]').textContent =
    `Data ${state.refreshedAt ? 'live' : 'synced'}, ${when.toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  $('[data-year]').textContent = String(new Date().getFullYear());
}

/* ------------------------------------------------------------ page motion -- */

/** The letters of the intro, as pixels. */
const GLYPHS = {
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
};

/** Where each pixel of the name goes, one line of it per entry of `lines`. */
function namePixels(lines, width, height) {
  const measure = line => [...line].reduce((w, c) => w + (GLYPHS[c]?.[0].length ?? 2) + 1, -1);
  const cols = Math.max(...lines.map(measure));
  const rows = lines.length * 9 - 2;
  const unit = Math.floor(Math.min((width * 0.82) / cols, (height * 0.5) / rows));
  const left = Math.round((width - cols * unit) / 2);
  const top = Math.round((height - rows * unit) / 2);

  const pixels = [];
  lines.forEach((line, l) => {
    let col = 0;
    for (const letter of line) {
      const glyph = GLYPHS[letter];
      glyph?.forEach((row, r) => [...row].forEach((on, c) => {
        if (on !== '#') return;
        // Four small squares to each pixel, for a finer grain in flight.
        for (const [dx, dy] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) {
          pixels.push({ x: left + (col + c + dx) * unit, y: top + (l * 9 + r + dy) * unit });
        }
      }));
      col += (glyph?.[0].length ?? 2) + 1;
    }
  });
  return { pixels, size: unit / 2 };
}

/**
 * The intro: pixels in the theme's colours rain in from all over, settle into
 * the name, and then the screen itself breaks into blocks that drop out to
 * uncover the page. Resolves as the page starts to show.
 *
 * One canvas and two tweened numbers, so a frame is a few hundred rectangles
 * and no layout. It starts a frame after the heavy page setup so its first
 * frames are not a jump.
 */
function playIntro(gsap, lenis) {
  const intro = $('[data-intro]');
  if (!intro) return Promise.resolve();
  // Already seen this session (flag read in <head>): straight to the hero.
  if (document.documentElement.classList.contains('intro-played')) {
    intro.remove();
    return Promise.resolve();
  }

  lenis?.stop();
  const canvas = $('[data-intro-canvas]', intro);
  const ctx = canvas.getContext('2d');
  const width = window.innerWidth;
  const height = window.innerHeight;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);

  const css = getComputedStyle(document.documentElement);
  const colour = name => css.getPropertyValue(`--${name}`).trim();
  const back = colour('color-bg');
  const settled = colour('color-accent');
  const flying = [settled, colour('tab-2'), colour('tab-3'), colour('color-text')];

  const { pixels, size } = namePixels(width < height ? ['OMAR', 'ALI'] : ['OMAR ALI'], width, height);
  for (const p of pixels) {
    p.fromX = gsap.utils.snap(size, Math.random() * width);
    p.fromY = gsap.utils.snap(size, Math.random() * height);
    p.delay = (p.x / width) * 0.45 + Math.random() * 0.15;
    p.colour = gsap.utils.random(flying);
  }

  // The cover, in blocks that go from the bottom left to the top right.
  const block = Math.ceil(Math.max(width, height) / 26);
  const blocks = [];
  for (let y = 0; y < height; y += block) {
    for (let x = 0; x < width; x += block) {
      blocks.push({ x, y, at: ((x / width + 1 - y / height) / 2) * 0.7 + Math.random() * 0.3 });
    }
  }

  const state = { build: 0, leave: 0 };
  const settle = gsap.parseEase('power3.out');
  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = back;
    for (const b of blocks) if (b.at >= state.leave) ctx.fillRect(b.x, b.y, block, block);
    for (const p of pixels) {
      const t = gsap.utils.clamp(0, 1, (state.build - p.delay) / 0.4);
      if (t === 0) continue;
      // The name goes with the part of the screen it is on.
      if (state.leave && ((p.x / width + 1 - p.y / height) / 2) * 0.7 + 0.1 < state.leave) continue;
      const e = settle(t);
      ctx.fillStyle = t === 1 ? settled : p.colour;
      // A hairline between squares keeps them looking like pixels.
      ctx.fillRect(p.fromX + (p.x - p.fromX) * e, p.fromY + (p.y - p.fromY) * e, size - 1, size - 1);
    }
  };
  draw();

  return new Promise(resolve => {
    const tl = gsap.timeline({ paused: true, onUpdate: draw })
      .to(state, { build: 1, duration: 1.7, ease: 'none' })
      .to(state, { leave: 1.01, duration: 0.9, ease: 'power1.inOut' }, '+=0.45')
      .call(resolve, null, '-=0.55')
      .add(() => {
        intro.remove();
        lenis?.start();
        window.ScrollTrigger?.refresh();
      });

    requestAnimationFrame(() => requestAnimationFrame(() => {
      // Marked on start, so refreshing mid-intro skips it too.
      try { sessionStorage.setItem('intro-played', '1'); } catch {}
      tl.play();
    }));
  });
}

function pageMotion({ gsap, ScrollTrigger, lenis, ease }) {
  const heroTimeline = gsap.timeline({ paused: true, defaults: { ease } })
    .from('[data-line]', { yPercent: 135, duration: 1.2, stagger: 0.12 }, 0.3)
    .from('[data-hero-sub]', { y: 24, opacity: 0, duration: 0.8 }, '-=0.8')
    .from('[data-hero-cta] > *', { y: 20, opacity: 0, duration: 0.6, stagger: 0.08 }, '-=0.6');
  // The from-states are applied now, so the CSS hold on the hero can lift.
  document.documentElement.classList.add('hero-ready');

  // The infinite loops only run while they are on screen: created paused,
  // and their triggers start them (onToggle also fires on load when in range).
  const caret = gsap.to('[data-cursor]', { opacity: 0, repeat: -1, yoyo: true, duration: 0.5, ease: 'steps(1)', paused: true });
  ScrollTrigger.create({
    trigger: '#hero',
    start: 'top bottom',
    end: 'bottom top',
    onToggle: self => caret.paused(!self.isActive),
  });

  // Marquee, sped up by scroll velocity and eased back to rest. One speed
  // value chases its target on the ticker: building a fresh pair of tweens on
  // every scroll update churned dozens of them a second.
  const marquee = gsap.to('[data-marquee]', { xPercent: -50, repeat: -1, duration: 40, ease: 'none', paused: true });
  let speed = 1;
  let boost = 1;
  ScrollTrigger.create({
    trigger: '.marquee',
    start: 'top bottom',
    end: 'bottom top',
    onToggle: self => marquee.paused(!self.isActive),
    onUpdate: self => {
      boost = Math.max(boost, 1 + Math.min(5, Math.abs(self.getVelocity()) / 500));
    },
  });
  gsap.ticker.add(() => {
    if (marquee.paused() || (speed === 1 && boost === 1)) return;
    speed += (boost - speed) * 0.25; // catch up in a few frames
    boost += (1 - boost) * 0.03; // then settle back over ~1.5s
    if (Math.abs(boost - 1) < 0.002 && Math.abs(speed - 1) < 0.002) speed = boost = 1;
    marquee.timeScale(speed);
  });

  manifesto(gsap, ScrollTrigger, ease);

  // Triggers were created in several passes (shared reveals first, page
  // effects after); put them back in page order so the manifesto pin's
  // spacing is accounted for by everything below it.
  ScrollTrigger.sort();
  ScrollTrigger.refresh();

  // Last, so none of the setup above lands inside the intro's frames.
  // With the intro skipped, still wait two frames so the setup above is
  // painted before the hero's first frame.
  heroTimeline.call(settleHero); // releases queued live updates
  playIntro(gsap, lenis, ease).then(() =>
    requestAnimationFrame(() => requestAnimationFrame(() => heroTimeline.play())),
  );
}

/**
 * "Code is temporary. Time complexity is eternal."
 *
 * Two phases, because they answer to different things:
 *   1. Entrance — plays on a clock as the section arrives, so the words are
 *      already legible by the time it is on screen. Characters rise out of
 *      per-word masks.
 *   2. The argument — the section pins and scroll drives it: "temporary."
 *      comes apart and falls away, then a rule draws under "eternal.".
 *      Scrubbed, so scrolling back up reassembles it.
 */
function manifesto(gsap, ScrollTrigger, ease) {
  const heading = $('[data-manifesto]');
  const SplitText = window.SplitText;
  if (!heading) return;
  if (!SplitText) {
    // Plugin blocked: the text is already in place, just show the rule.
    gsap.set('[data-eternal]', { '--rule': 1 });
    return;
  }
  gsap.registerPlugin(SplitText);

  // Words and chars only — no line split, so nothing depends on font metrics
  // and a late webfont swap cannot leave stale lines behind.
  const split = SplitText.create(heading, {
    type: 'words,chars',
    mask: 'words',
    wordsClass: 'm-word',
    charsClass: 'm-char',
  });

  const [first, second] = $$('.poster__line', heading);
  const decay = $('[data-decay]', heading);
  const decayChars = $$('.m-char', decay);
  const decayMasks = split.masks.filter(m => decay.contains(m));

  gsap.timeline({
    defaults: { ease },
    scrollTrigger: { trigger: '#manifesto', start: 'top 72%', toggleActions: 'play none none reverse' },
  })
    .from('[data-manifesto-label]', { opacity: 0, y: 12, duration: 0.5 })
    .from($$('.m-char', first), { yPercent: 115, duration: 0.9, stagger: 0.022 }, 0.05)
    .from($$('.m-char', second), { yPercent: 115, duration: 0.9, stagger: 0.022 }, 0.3);

  const scatter = gsap.utils.random(-1, 1, true);

  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#manifesto',
      start: 'center center',
      end: '+=85%',
      pin: true,
      scrub: 0.6,
    },
  })
    // Let the falling letters leave their word masks instead of being clipped.
    .set(decayMasks, { overflow: 'visible' }, 0)
    .to(decayChars, {
      y: () => `${0.5 + Math.random() * 0.9}em`,
      x: () => `${scatter() * 0.15}em`,
      rotation: () => scatter() * 28,
      opacity: 0.1,
      filter: 'blur(3px)',
      duration: 1,
      ease: 'power2.in',
      stagger: { each: 0.06, from: 'random' },
    }, 0.1)
    .to('[data-eternal]', { '--rule': 1, duration: 0.7, ease: 'power3.out' }, 0.75)
    // A short hold so the finished line sits still before the pin releases.
    .to({}, { duration: 0.3 });
}

/* ---------------------------------------------------------------- boot ---- */

/** Repaint what a source feeds; with no source, everything (first paint). */
function paint(state, source) {
  if (!source || source === 'codeforces') {
    renderStats(state);
  }
  if (!source || source === 'github') renderProjects(state);
  renderFreshness(state);
  drawIcons();
}

async function main() {
  renderMarquee();

  // Something shown on the page changed (polls that bring back the same
  // numbers never get here). Repainting replaces nodes the motion layer had
  // already bound, so re-arm the reveals and counters for the new ones —
  // both calls skip anything they have handled before. The repaint and
  // refresh cost a few frames, so they wait out the intro and hero entrance.
  const state = await liveData((next, source) => heroSettled.then(() => {
    paint(next, source);
    if (!reducedMotion()) {
      revealBatch();
      countUp();
    }
    window.ScrollTrigger?.refresh();
  }));

  renderContacts(state);
  paint(state);

  await waitForLibs();
  if (!startMotion({ onContext: pageMotion }).lenis) settleHero(); // nothing to wait for
}

let settleHero;
const heroSettled = new Promise(resolve => (settleHero = resolve));

main().catch(err => {
  console.error('[portfolio]', err);
  document.querySelector('[data-intro]')?.remove();
  document.documentElement.classList.add('hero-ready');
  settleHero();
});
