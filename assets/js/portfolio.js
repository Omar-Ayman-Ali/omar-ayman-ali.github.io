/**
 * Portfolio page — renders every figure from live Codeforces + GitHub data,
 * then hands the finished DOM to the shared GSAP/Lenis motion engine.
 */

import { liveData, solvedCount } from './data.js';
import {
  startMotion, waitForLibs, drawIcons, countUp, revealBatch, keepCounts, boxHover,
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

// Everything here should be checkable against a public repository.
const PILLARS = [
  {
    num: '01',
    icon: 'monitor',
    title: 'Linux desktop plugins',
    body: 'Plugins for the Omarchy shell: drawing and presenting on screen, syncing game saves with Windows, and locking the PC when a phone disconnects.',
    tags: ['Teach', 'SaveSync', 'Phone Lock'],
  },
  {
    num: '02',
    icon: 'message-square',
    title: 'Discord plugins',
    body: 'Plugins for Vencord and Vesktop: finding closed DMs, searching messages quickly, and managing or exporting your own messages.',
    tags: ['DM Archive', 'Fast Search', 'Message Manager'],
  },
];

const ARSENAL = [
  {
    label: 'Platforms',
    icon: 'layers',
    items: [
      { name: 'Omarchy', note: 'Shell plugins for a Linux desktop' },
      { name: 'Vencord & Vesktop', note: 'Plugins for the Discord client' },
      { name: 'The web', note: 'This site, and a storefront training project' },
    ],
  },
  {
    label: 'C++ practice',
    icon: 'code',
    items: [
      { name: 'Codeforces', note: 'Implementation, math, greedy and sorting' },
      { name: 'Training sheets', note: 'Assiut University, acmASCIS, IEEE CodeRefine' },
      { name: 'Hospital system', note: 'A university team project for the terminal' },
    ],
  },
];

const MARQUEE = [
  'C++', 'Omarchy', 'Java', 'Vesktop', 'Python',
  'JavaScript', 'Vencord', 'Codeforces',
];

/* ------------------------------------------------------------- renderers -- */

function renderStats(state) {
  const cf = state.codeforces;
  const stats = [
    { icon: 'folder-git-2', value: fmt(state.github?.publicRepos ?? 0), label: 'Public repositories' },
    { icon: 'check-check', value: fmt(solvedCount(state)), label: 'Problems solved on Codeforces' },
    {
      icon: 'trending-up',
      value: cf ? fmt(cf.maxRating) : '—',
      label: cf ? `Peak rating · ${cf.contests.length} rated round${cf.contests.length === 1 ? '' : 's'}` : 'Peak rating',
    },
    { icon: 'graduation-cap', value: 'ASU', label: 'AI Department, Year 2' },
  ];

  keepCounts($('[data-stats]'), root => root.replaceChildren(
    ...stats.map(s =>
      el('div', { class: 'stat', 'data-reveal': '', 'data-box': '' }, [
        icon(s.icon),
        el('p', { class: 'stat__value', 'data-count': '', text: s.value }),
        el('p', { class: 'stat__label', text: s.label }),
      ]),
    ),
  ));
}

function renderFacts(state) {
  const cf = state.codeforces;
  const facts = [
    { icon: 'map-pin', k: 'Based in', v: 'Cairo, Egypt' },
    { icon: 'crosshair', k: 'Focus', v: 'Omarchy and Vesktop plugins' },
    { icon: 'at-sign', k: 'Handle', v: cf?.handle ?? state.config.handles.codeforces },
    { icon: 'building-2', k: 'Organization', v: cf?.organization || state.config.identity.university },
  ];

  $('[data-facts]').replaceChildren(
    ...facts.map(f =>
      el('div', { class: 'fact' }, [
        icon(f.icon),
        el('span', { class: 'k', text: f.k }),
        el('span', { class: 'v', text: f.v }),
      ]),
    ),
  );
}

function renderPillars() {
  $('[data-pillars]').replaceChildren(
    ...PILLARS.map(p =>
      el('article', { class: 'pillar', 'data-reveal': '' }, [
        el('div', { class: 'pillar__top' }, [
          el('span', { class: 'pillar__icon' }, [icon(p.icon)]),
          el('span', { class: 'pillar__num', text: p.num }),
        ]),
        el('h3', { text: p.title }),
        el('p', { text: p.body }),
        el('div', { class: 'tags' }, p.tags.map(t => el('span', { class: 'tag tag-outline', text: t }))),
      ]),
    ),
  );
}

function renderArsenal() {
  $('[data-arsenal]').replaceChildren(
    ...ARSENAL.map(g =>
      el('div', { class: 'arsenal', 'data-reveal': '' }, [
        el('div', { class: 'arsenal__head' }, [icon(g.icon), g.label]),
        el('div', { class: 'arsenal__list' },
          g.items.map(it =>
            el('div', { class: 'arsenal__item' }, [
              el('div', { class: 'n', text: it.name }),
              el('div', { class: 'note', text: it.note }),
            ]),
          ),
        ),
      ]),
    ),
  );
}

/**
 * The featured projects: a looping recording of each one at work, a short
 * description and its link. site.config.json picks them (featuredRepos, in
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
    ...repos.map((r, i) => {
      const p = details[r.name.toLowerCase()] ?? {};
      const title = p.title ?? r.name;

      return el('article', { class: 'project', 'data-reveal': '' }, [
        p.demo && el('figure', { class: 'project__demo' }, [
          el('picture', {}, [
            // A still frame for visitors who ask for less motion.
            el('source', { media: '(prefers-reduced-motion: reduce)', srcset: `${p.demo}.webp` }),
            // loading comes before src, or the browser starts fetching at once.
            el('img', { loading: 'lazy', decoding: 'async', width: 960, height: 600, alt: p.alt ?? '', src: `${p.demo}.gif` }),
          ]),
        ]),
        el('div', { class: 'project__copy' }, [
          el('span', { class: 'project__kind', text: `${String(i + 1).padStart(2, '0')} — ${p.kind ?? r.language ?? 'Repository'}` }),
          el('h3', { text: title }),
          el('p', { text: p.description ?? r.description ?? '' }),
          p.does && el('ul', { class: 'project__does' }, p.does.map(t => el('li', { text: t }))),
          el('div', { class: 'project__links' }, [
            p.page && el('a', { class: 'project__link', href: p.page }, [`About ${title}`, icon('arrow-right')]),
            el('a', {
              class: 'project__link project__link--quiet',
              href: r.url,
              target: '_blank',
              rel: 'noopener',
              'aria-label': `${title} on GitHub`,
            }, ['GitHub', icon('arrow-up-right')]),
          ].filter(Boolean)),
        ]),
      ].filter(Boolean));
    }),
  );
}

function renderContacts(state) {
  const { identity, handles } = state.config;
  const contacts = [
    { icon: 'mail', label: 'Email', value: identity.email, url: `mailto:${identity.email}` },
    { icon: 'git-branch', label: 'GitHub', value: handles.github, url: `https://github.com/${handles.github}` },
    { icon: 'trophy', label: 'Codeforces', value: handles.codeforces, url: `https://codeforces.com/profile/${handles.codeforces}` },
    { icon: 'briefcase', label: 'LinkedIn', value: identity.linkedin.replace(/.*\/in\/|\/$/g, ''), url: identity.linkedin },
  ];

  $('[data-contacts]').replaceChildren(
    ...contacts.map(c =>
      el('a', {
        class: 'contact-item',
        href: c.url,
        'data-reveal': '',
        ...(c.url.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener' }),
      }, [
        el('span', { class: 'contact-item__icon' }, [icon(c.icon)]),
        el('span', { class: 'contact-item__text' }, [
          el('span', { class: 'contact-item__label', text: c.label }),
          el('span', { class: 'contact-item__value', text: c.value }),
        ]),
      ]),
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
    `Data ${state.refreshedAt ? 'live' : 'synced'} · ${when.toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  $('[data-year]').textContent = String(new Date().getFullYear());
}

/* ------------------------------------------------------------ page motion -- */

/**
 * The compile-sequence preloader. Resolves once the page is revealed.
 *
 * Kept cheap per frame so it holds 60fps: only transforms and opacity are
 * tweened (the exit slides the panel away instead of animating a full-screen
 * clip-path, which repaints every pixel each frame), text nodes are only
 * written when their value actually changes, and the timeline is started a
 * frame after the heavy page setup so its first frames are not a jump.
 */
function playIntro(gsap, lenis, ease) {
  const intro = $('[data-intro]');
  if (!intro) return Promise.resolve();
  // Already seen this session (flag read in <head>): straight to the hero.
  if (document.documentElement.classList.contains('intro-played')) {
    intro.remove();
    return Promise.resolve();
  }

  lenis?.stop();
  const count = intro.querySelector('[data-intro-count]');
  const log = intro.querySelector('[data-intro-log]');
  const steps = ['Loading projects', 'Reading Codeforces', 'Reading GitHub', 'Ready'];
  const progress = { p: 0 };
  let shownCount = -1;
  let shownStep = -1;

  const LOAD = 2.4; // counter + rail duration, seconds
  const EXIT = 1;

  const tl = gsap.timeline({ paused: true, defaults: { ease } })
    .from('[data-intro-kicker]', { y: 16, opacity: 0, duration: 0.7 })
    .from('[data-intro-word]', { yPercent: 110, duration: 1.3, stagger: 0.14 }, 0.1)
    .to(progress, {
      p: 100,
      duration: LOAD,
      ease: 'power2.inOut',
      onUpdate: () => {
        const n = Math.round(progress.p);
        if (n !== shownCount) {
          shownCount = n;
          count.textContent = String(n).padStart(3, '0');
        }
        const step = Math.min(3, Math.floor(progress.p / 34));
        if (step !== shownStep) {
          shownStep = step;
          log.textContent = steps[step];
        }
      },
    }, 0.2)
    .to('[data-intro-bar]', { scaleX: 1, duration: LOAD, ease: 'power2.inOut' }, 0.2)
    .to('[data-intro-word]', { yPercent: -110, duration: 0.7, stagger: 0.06, ease: 'power3.in' }, '+=0.15')
    .to(intro, { yPercent: -100, duration: EXIT, ease: 'expo.inOut' }, '-=0.2')
    .add(() => {
      intro.remove();
      lenis?.start();
      window.ScrollTrigger?.refresh();
    });

  // Hand the hero its cue as the panel starts to leave.
  const exitAt = tl.duration() - EXIT;

  return new Promise(resolve => {
    tl.call(resolve, null, exitAt);
    // Wait for webfonts (so the name never reflows mid-animation) and for two
    // frames, so the page setup that ran this tick has been painted.
    const fonts = Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 1200))]);
    fonts.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      // Marked on start, so refreshing mid-intro skips it too.
      try { sessionStorage.setItem('intro-played', '1'); } catch {}
      tl.play();
    })));
  });
}

function pageMotion({ gsap, ScrollTrigger, lenis, ease }) {
  const heroTimeline = gsap.timeline({ paused: true, defaults: { ease } })
    .from('[data-hero-kicker]', { y: 20, opacity: 0, duration: 0.6 })
    .from('[data-line]', { yPercent: 110, duration: 1.2, stagger: 0.12 }, '-=0.3')
    .from('[data-hero-sub]', { y: 24, opacity: 0, duration: 0.8 }, '-=0.8')
    .from('[data-hero-cta] > *', { y: 20, opacity: 0, duration: 0.6, stagger: 0.08 }, '-=0.6')
    .from('[data-hero-fig]', { clipPath: 'inset(0 100% 0 0)', duration: 1.3, ease: 'expo.inOut' }, 0.5)
    .from('[data-hero-fig] [data-hero-media]', { opacity: 0, y: 10, duration: 0.6 }, '-=0.3');
  // The from-states are applied now, so the CSS hold on the hero can lift.
  document.documentElement.classList.add('hero-ready');

  gsap.to('[data-hero-fig]', {
    yPercent: -10,
    ease: 'none',
    scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true },
  });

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
    renderFacts(state);
  }
  if (!source || source === 'github') renderProjects(state);
  renderFreshness(state);
  drawIcons();
}

async function main() {
  renderPillars();
  renderArsenal();
  renderMarquee();

  // Something shown on the page changed (polls that bring back the same
  // numbers never get here). Repainting replaces nodes the motion layer had
  // already bound, so re-arm the reveals and counters for the new ones —
  // both calls skip anything they have handled before. The repaint and
  // refresh cost a few frames, so they wait out the intro and hero entrance.
  const state = await liveData((next, source) => heroSettled.then(() => {
    paint(next, source);
    revealBatch();
    countUp();
    window.ScrollTrigger?.refresh();
  }));

  renderContacts(state);
  paint(state);

  await waitForLibs();
  if (!startMotion({ onContext: pageMotion }).lenis) settleHero(); // nothing to wait for
  boxHover('[data-stats]');
}

let settleHero;
const heroSettled = new Promise(resolve => (settleHero = resolve));

main().catch(err => {
  console.error('[portfolio]', err);
  document.querySelector('[data-intro]')?.remove();
  document.documentElement.classList.add('hero-ready');
  settleHero();
});
