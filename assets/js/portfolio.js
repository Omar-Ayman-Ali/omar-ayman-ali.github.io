/**
 * Portfolio page — renders every figure from live Codeforces + GitHub data,
 * then hands the finished DOM to the shared GSAP/Lenis motion engine.
 */

import { liveData, solvedCount, buildCalendar, solveTimes, daysFrom } from './data.js';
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

/** The last 12 months of solves, one square a day. */
function renderYear(state) {
  const { cells } = buildCalendar(daysFrom(solveTimes(state)), { unit: 'problems' });
  $('[data-year-grid]').replaceChildren(
    ...cells.map(c => el('span', { style: `background: var(--h${c.level})`, title: c.label })),
  );
}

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
 * The featured projects as a strip of slanted panes, one open at a time, with
 * the open one's description beneath. site.config.json picks them
 * (featuredRepos, in order) and describes them (projects); anything it leaves
 * out falls back to what GitHub says about the repository.
 */
function renderProjects(state) {
  const gh = state.github;
  if (!gh) return;

  const details = state.config.projects ?? {};
  const byName = new Map(gh.repos.map(r => [r.name.toLowerCase(), r]));
  const projects = (state.config.featuredRepos ?? [])
    .map(name => byName.get(name.toLowerCase()))
    .filter(Boolean)
    .map(r => {
      const p = details[r.name.toLowerCase()] ?? {};
      return {
        ...p,
        id: p.page?.replace('.html', '') ?? r.name.toLowerCase(),
        title: p.title ?? r.name,
        kind: p.kind ?? r.language ?? 'Repository',
        description: p.description ?? r.description ?? '',
        url: r.url,
      };
    });

  // Live data repaints this section. If nothing shown here changed, keep the
  // nodes so the recordings do not restart.
  const section = $('[data-projects]');
  const key = JSON.stringify(projects.map(p => [p.title, p.url, p.description]));
  if (!projects.length || section.dataset.key === key) return;
  section.dataset.key = key;

  const panes = projects.map((p, i) =>
    el('button', {
      type: 'button',
      class: 'pane',
      role: 'tab',
      id: `pane-${p.id}`,
      'data-tab': (i % 3) + 1,
      'aria-controls': `about-${p.id}`,
      'aria-label': p.title,
    }, [
      el('span', { class: 'pane__shot' }, [
        p.demo && el('picture', {}, [
          // A still frame for visitors who ask for less motion.
          el('source', { media: '(prefers-reduced-motion: reduce)', srcset: `${p.demo}.webp` }),
          el('img', { decoding: 'async', width: 960, height: 600, alt: p.alt ?? '', src: `${p.demo}.gif` }),
        ]),
      ]),
      el('span', { class: 'pane__name', text: p.title }),
    ]),
  );

  const texts = projects.map(p =>
    el('article', { class: 'show__text', role: 'tabpanel', id: `about-${p.id}`, 'aria-labelledby': `pane-${p.id}` }, [
      el('div', {}, [
        el('h2', { text: p.title }),
        el('p', { class: 'show__kind', text: p.kind }),
      ]),
      el('p', { class: 'show__lead', text: p.description }),
      el('ul', {}, (p.does ?? []).map(t => el('li', { text: t }))),
      el('div', { class: 'hero__links' }, [
        p.page && el('a', { href: p.page, text: `Open ${p.title}` }),
        el('a', { href: p.url, target: '_blank', rel: 'noopener', 'aria-label': `${p.title} on GitHub`, text: 'GitHub' }),
      ]),
    ]),
  );

  const strip = el('div', { class: 'show__strip', role: 'tablist', 'aria-label': 'Plugins', 'data-reveal': '' }, panes);
  section.replaceChildren(strip, el('div', { class: 'show__texts' }, texts));
  paneStrip(strip, panes, texts);
}

/** Opens whichever pane the pointer, a tap or the arrow keys land on. */
let openPane = () => {};

function paneStrip(strip, panes, texts) {
  const moves = () => window.gsap && !reducedMotion();
  let open = -1;

  // Pixel widths, so the panes always fill the strip exactly: the open one
  // fits its recording between its slanted sides and the rest share what's left.
  const widths = () => {
    const slant = parseFloat(getComputedStyle(panes[1] ?? panes[0]).marginLeft) * -1 + 10;
    const full = $('.pane__shot', panes[0]).offsetWidth + slant * 2;
    const total = strip.clientWidth + (panes.length - 1) * (slant - 10);
    const shut = Math.max(slant * 2, (total - full) / Math.max(1, panes.length - 1));
    return panes.map((_, i) => (i === open ? total - shut * (panes.length - 1) : shut));
  };

  const place = animate => {
    const to = widths();
    panes.forEach((pane, i) => {
      const parts = [
        [pane, { width: to[i] }],
        [$('.pane__shot', pane), { opacity: i === open ? 1 : 0 }],
        [$('.pane__name', pane), { opacity: i === open ? 0 : 1 }],
      ];
      for (const [node, vars] of parts) {
        if (animate) window.gsap.to(node, { ...vars, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
        else if ('width' in vars) node.style.width = `${vars.width}px`;
        else node.style.opacity = vars.opacity;
      }
    });
  };

  const show = index => {
    if (index === open || !panes[index]) return;
    const first = open < 0;
    open = index;
    panes.forEach((pane, i) => {
      pane.setAttribute('aria-selected', String(i === open));
      pane.tabIndex = i === open ? 0 : -1;
      texts[i].classList.toggle('is-open', i === open);
    });
    place(!first && moves());
    if (!first && moves()) {
      window.gsap.fromTo(texts[open].children, { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out', stagger: 0.05, overwrite: 'auto' });
    }
  };

  let waiting;
  panes.forEach((pane, i) => {
    pane.addEventListener('click', () => show(i));
    pane.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse') return;
      // A moment's pause, so crossing the strip does not flick through it.
      clearTimeout(waiting);
      waiting = setTimeout(() => show(i), 90);
    });
    pane.addEventListener('pointerleave', () => clearTimeout(waiting));
  });
  strip.addEventListener('keydown', event => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    show((open + by + panes.length) % panes.length);
    panes[open].focus({ preventScroll: true });
  });
  new ResizeObserver(() => place(false)).observe(strip);

  openPane = id => show(panes.findIndex(p => p.id === `pane-${id}`));
  show(0);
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

/** The letters of the name, as pixels. */
const GLYPHS = {
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
};

/** Where each pixel of the name goes to fill a box, in the box's own terms. */
function namePixels({ width, height }) {
  const lines = width / height > 3 ? ['OMAR ALI'] : ['OMAR', 'ALI'];
  const measure = line => [...line].reduce((w, c) => w + (GLYPHS[c]?.[0].length ?? 2) + 1, -1);
  const cols = Math.max(...lines.map(measure));
  const rows = lines.length * 9 - 2;
  const unit = Math.floor(Math.min(width / cols, height / rows) * 2) / 2;
  const top = (height - rows * unit) / 2;

  const pixels = [];
  lines.forEach((line, l) => {
    let x = (width - measure(line) * unit) / 2;
    for (const letter of line) {
      const glyph = GLYPHS[letter];
      glyph?.forEach((row, r) => [...row].forEach((on, c) => {
        if (on !== '#') return;
        // Four small squares to each pixel, for a finer grain in motion.
        for (const [dx, dy] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) {
          pixels.push({ x: x + (c + dx) * unit, y: top + (l * 9 + r + dy) * unit });
        }
      }));
      x += ((glyph?.[0].length ?? 2) + 1) * unit;
    }
  });
  return { pixels, size: unit / 2 };
}

const themeColour = name => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();

function fitCanvas(canvas, width, height) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  return ctx;
}

/**
 * The name at the top of the page. Its pixels scatter from the pointer and
 * spring back, showing the theme's other colours while they are out of place.
 * It only draws while something is moving, and takes on a new theme at once.
 */
function pixelName(box) {
  const canvas = $('canvas', box);
  const BLEED = 48; // matches .hero__name canvas in site.css
  const REACH = 90;
  let ctx;
  let pixels = [];
  let size = 0;
  let colours = [];
  let pointer = null;
  let running = false;

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pixels.forEach((p, i) => {
      const away = Math.abs(p.dx) + Math.abs(p.dy) > size;
      ctx.fillStyle = colours[away ? 1 + (i % 2) : 0];
      // A hairline between squares keeps them looking like pixels.
      ctx.fillRect(BLEED + p.x + p.dx, BLEED + p.y + p.dy, size - 1, size - 1);
    });
  };

  const step = () => {
    let moving = false;
    for (const p of pixels) {
      let toX = 0;
      let toY = 0;
      if (pointer) {
        const x = p.x + size / 2 - pointer.x;
        const y = p.y + size / 2 - pointer.y;
        const distance = Math.hypot(x, y) || 1;
        if (distance < REACH) {
          const push = (1 - distance / REACH) * BLEED * p.give;
          toX = (x / distance) * push;
          toY = (y / distance) * push;
        }
      }
      p.dx += (toX - p.dx) * 0.16;
      p.dy += (toY - p.dy) * 0.16;
      if (Math.abs(toX - p.dx) + Math.abs(toY - p.dy) > 0.1) moving = true;
      else { p.dx = toX; p.dy = toY; }
    }
    draw();
    if (!moving) {
      running = false;
      window.gsap.ticker.remove(step);
    }
  };
  const wake = () => {
    if (running || !window.gsap || reducedMotion()) return;
    running = true;
    window.gsap.ticker.add(step);
  };

  const paint = () => {
    colours = ['color-accent', 'tab-2', 'tab-3'].map(themeColour);
    draw();
  };
  new ResizeObserver(() => {
    const { offsetWidth: width, offsetHeight: height } = box;
    ctx = fitCanvas(canvas, width + BLEED * 2, height + BLEED * 2);
    ({ pixels, size } = namePixels({ width, height }));
    for (const p of pixels) Object.assign(p, { dx: 0, dy: 0, give: 0.5 + Math.random() * 0.5 });
    paint();
  }).observe(box);
  new MutationObserver(() => ctx && paint())
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-palette'] });

  window.addEventListener('pointermove', event => {
    const rect = box.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const near = x > -REACH && y > -REACH && x < rect.width + REACH && y < rect.height + REACH;
    if (!near && !pointer) return;
    pointer = near ? { x, y } : null;
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer = null; wake(); });
}

/**
 * The intro: the name, as large as the screen allows, phases in. Three copies
 * of it in the theme's colours ripple out of step with each other, fill in
 * pixel by pixel, and fall into step as one name. It then moves to its place on
 * the page and the screen around it breaks into blocks that drop out.
 * Resolves as the page starts to show. A click or a key hurries it along.
 *
 * One canvas and a few tweened numbers, so a frame is a few hundred rectangles
 * and no layout. It starts a frame after the heavy page setup so its first
 * frames are not a jump.
 */
function playIntro(gsap, lenis) {
  const intro = $('[data-intro]');
  if (!intro) return Promise.resolve();
  // Decided in <head>: arriving from another page here goes straight to the hero.
  if (document.documentElement.classList.contains('no-intro')) {
    intro.remove();
    return Promise.resolve();
  }

  lenis?.stop();
  // A refresh puts the page back where it was, at a moment of the browser's
  // choosing. The intro ends at the top, so go there now and before landing.
  const toTop = () => window.scrollTo({ top: 0, behavior: 'instant' });
  toTop();
  const width = window.innerWidth;
  const height = window.innerHeight;
  const ctx = fitCanvas($('[data-intro-canvas]', intro), width, height);

  const back = themeColour('color-bg');
  // Drawn in this order, so the name itself ends up on top.
  const copies = [
    { colour: themeColour('tab-3'), phase: (Math.PI * 4) / 3 },
    { colour: themeColour('tab-2'), phase: (Math.PI * 2) / 3 },
    { colour: themeColour('color-accent'), phase: 0 },
  ];

  const name = $('[data-name]');
  let box = name.getBoundingClientRect();
  const { pixels, size } = namePixels(box);
  for (const p of pixels) p.at = Math.random();

  // From the middle of the screen, enlarged, to where it sits on the page.
  const large = Math.min((width * 0.88) / box.width, (height * 0.6) / box.height);
  const startX = (width - box.width * large) / 2;
  const startY = (height - box.height * large) / 2;
  const reach = Math.min(width * 0.12, 150);

  // The cover, in blocks that go from the name outwards.
  const block = Math.ceil(Math.max(width, height) / 26);
  const blocks = [];
  const midX = box.left + box.width / 2;
  const midY = box.top + box.height / 2;
  const far = Math.hypot(Math.max(midX, width - midX), Math.max(midY, height - midY));
  for (let y = 0; y < height; y += block) {
    for (let x = 0; x < width; x += block) {
      blocks.push({ x, y, at: (Math.hypot(x + block / 2 - midX, y + block / 2 - midY) / far) * 0.7 + Math.random() * 0.3 });
    }
  }

  const state = { show: 0, apart: 1, turn: 0, land: 0, leave: 0 };
  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = back;
    for (const b of blocks) if (b.at >= state.leave) ctx.fillRect(b.x, b.y, block, block);

    // The page under the cover can still shift, as fonts arrive for one.
    if (state.land) box = name.getBoundingClientRect();
    const scale = gsap.utils.interpolate(large, 1, state.land);
    const left = gsap.utils.interpolate(startX, box.left, state.land);
    const top = gsap.utils.interpolate(startY, box.top, state.land);
    const side = size * scale - 1;
    // Once they are in step only the name itself is left to draw.
    for (const { colour, phase } of state.apart ? copies : copies.slice(-1)) {
      ctx.fillStyle = colour;
      for (const p of pixels) {
        if (p.at >= state.show) continue;
        const ripple = Math.sin((p.y / box.height) * 5 + state.turn + phase) * reach * state.apart;
        ctx.fillRect(left + p.x * scale + ripple, top + p.y * scale, side, side);
      }
    }
  };
  draw();
  intro.classList.add('is-playing'); // the canvas covers the page from here

  return new Promise(resolve => {
    const hurry = () => tl.timeScale(5);
    const tl = gsap.timeline({ paused: true, onUpdate: draw })
      .to(state, { show: 1, duration: 1.3, ease: 'power1.in' })
      .to(state, { turn: Math.PI * 3, duration: 2.3, ease: 'none' }, 0)
      .to(state, { apart: 0, duration: 2.1, ease: 'power2.inOut' }, 0.2)
      .call(toTop, null, '+=0.4')
      .to(state, { land: 1, duration: 0.8, ease: 'power3.inOut' }, '+=0.05')
      .to(state, { leave: 1.01, duration: 0.9, ease: 'power1.inOut' }, '-=0.1')
      .call(resolve, null, '-=0.75')
      .add(() => {
        intro.remove();
        window.removeEventListener('keydown', hurry);
        lenis?.start();
        window.ScrollTrigger?.refresh();
      });
    intro.addEventListener('pointerdown', hurry);
    window.addEventListener('keydown', hurry);

    requestAnimationFrame(() => requestAnimationFrame(() => tl.play()));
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
  playIntro(gsap, lenis).then(() =>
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
    renderYear(state);
  }
  if (!source || source === 'github') renderProjects(state);
  renderFreshness(state);
  drawIcons();
}

async function main() {
  pixelName($('[data-name]'));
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

  // An address ending in a plugin's name arrives with that pane open.
  const wanted = location.hash.slice(1);
  if (document.getElementById(`pane-${wanted}`)) {
    openPane(wanted);
    requestAnimationFrame(() => $('#plugins').scrollIntoView());
  }

  // Links to one plugin open its pane; the scroll itself is motion.js's job.
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-open]');
    if (link) openPane(link.dataset.open);
  });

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
