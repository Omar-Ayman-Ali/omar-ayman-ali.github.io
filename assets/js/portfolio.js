/**
 * Portfolio page — renders every figure from live Codeforces + GitHub data,
 * then hands the finished DOM to the shared GSAP/Lenis motion engine.
 */

import { liveData, solvedCount } from './data.js';
import {
  startMotion, waitForLibs, drawIcons, countUp, revealBatch, keepCounts,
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
 * One workspace per featured project: a looping recording of it at work, what
 * it is, and what it does. site.config.json picks them (featuredRepos, in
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
      const id = p.page?.replace('.html', '') ?? r.name.toLowerCase();

      return el('article', { class: `ws ws--${'abc'[i % 3]}`, id }, [
        el('div', { class: 'win win--name' }, [
          el('div', { class: 'win__body' }, [
            el('div', {}, [
              el('h2', { text: title }),
              el('p', { class: 'win__kind', text: p.kind ?? r.language ?? 'Repository' }),
            ]),
            el('div', {}, [
              el('p', { text: p.description ?? r.description ?? '' }),
              el('div', { class: 'cta-row' }, [
                p.page && el('a', { class: 'btn btn-primary btn-inline', href: p.page, text: `Open ${title}` }),
                el('a', {
                  class: 'btn btn-secondary btn-inline',
                  href: r.url,
                  target: '_blank',
                  rel: 'noopener',
                  'aria-label': `${title} on GitHub`,
                  text: 'GitHub',
                }),
              ]),
            ]),
          ]),
        ]),
        p.demo && el('figure', { class: 'win win--demo', 'data-active': '' }, [
          el('picture', {}, [
            // A still frame for visitors who ask for less motion.
            el('source', { media: '(prefers-reduced-motion: reduce)', srcset: `${p.demo}.webp` }),
            // loading comes before src, or the browser starts fetching at once.
            el('img', { loading: 'lazy', decoding: 'async', width: 960, height: 600, alt: p.alt ?? '', src: `${p.demo}.gif` }),
          ]),
        ]),
        p.does && el('div', { class: 'win win--does' }, [
          el('ul', {}, p.does.map(t => el('li', { text: t }))),
        ]),
      ]);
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

/** Cairo time in the bar, for anyone deciding when to write. */
function startClock() {
  const clock = $('[data-clock]');
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' });
  const tick = () => {
    clock.textContent = `${time.format(new Date())} in Cairo`;
    setTimeout(tick, 60000 - (Date.now() % 60000));
  };
  tick();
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
    .from('[data-line]', { yPercent: 110, duration: 1.2, stagger: 0.12 }, 0.3)
    .from('[data-hero-sub]', { y: 24, opacity: 0, duration: 0.8 }, '-=0.8')
    .from('[data-hero-cta] > *', { y: 20, opacity: 0, duration: 0.6, stagger: 0.08 }, '-=0.6')
    .from('[data-hero-fig]', { clipPath: 'inset(0 100% 0 0)', duration: 1.3, ease: 'expo.inOut' }, 0.5)
    .from('[data-hero-fig] [data-hero-media]', { opacity: 0, y: 10, duration: 0.6 }, '-=0.3');
  // The from-states are applied now, so the CSS hold on the hero can lift.
  document.documentElement.classList.add('hero-ready');

  workspaces(gsap, ScrollTrigger, lenis);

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
 * Pins the desktop and slides from one workspace to the next as you scroll.
 * Each one holds still for a while before the next slides in. Too small a
 * screen for tiles leaves the workspaces stacked, as the stylesheet has them.
 */
function workspaces(gsap, ScrollTrigger, lenis) {
  const desktop = $('[data-desktop]');
  const track = $('[data-track]');
  const nav = $('[data-nav]');
  const panels = () => $$('.ws', track);
  const links = $$('a[href^="#"]', nav);

  const mark = panel => links.forEach(link => {
    const here = panel && (link.hash === `#${panel.id}` || (!panel.id && link.hash === '#hero'));
    if (here) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });

  gsap.matchMedia().add('(min-width: 1000px) and (min-height: 600px)', () => {
    const last = panels().length - 1;
    if (last < 1) return undefined;
    desktop.classList.add('is-sliding');

    const HOLD = 0.6; // against a slide of 1
    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: desktop,
        start: () => `top ${nav.offsetHeight}px`,
        end: () => `+=${last * window.innerHeight * 1.1}`,
        pin: true,
        scrub: true,
        onToggle: self => mark(self.isActive ? panels()[at(self.progress)] : null),
        onUpdate: self => mark(self.isActive ? panels()[at(self.progress)] : null),
      },
    });
    const at = progress => Math.round(progress * last);
    timeline.to({}, { duration: HOLD / 2 });
    for (let i = 1; i <= last; i++) {
      timeline
        .to(track, { xPercent: -100 * i, duration: 1, ease: 'power2.inOut' })
        .to({}, { duration: i === last ? HOLD / 2 : HOLD });
    }
    const st = timeline.scrollTrigger;
    // Short of the very end for the last one, so the desktop is still pinned.
    const show = i => lenis.scrollTo(st.start + (st.end - st.start) * Math.min(i / last, 0.98));

    // Every workspace shares one scroll position, so links to them (and the
    // keyboard reaching into one) are turned into a place along the pin.
    const onClick = event => {
      const link = event.target.closest?.('a[href^="#"]');
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey) return;
      const i = panels().findIndex(p => p.id && `#${p.id}` === link.hash);
      if (i < 0) return;
      event.preventDefault();
      show(i);
      history.replaceState(null, '', link.hash);
    };
    const onFocus = event => {
      if (!event.target.matches(':focus-visible')) return;
      const i = panels().findIndex(p => p.contains(event.target));
      if (i >= 0 && i !== at(st.progress)) show(i);
    };
    document.addEventListener('click', onClick, true);
    track.addEventListener('focusin', onFocus);

    // Arriving on a link to one plugin.
    const linked = panels().findIndex(p => p.id && `#${p.id}` === window.location.hash);
    if (linked > 0) setTimeout(() => show(linked), 500);

    return () => {
      desktop.classList.remove('is-sliding');
      document.removeEventListener('click', onClick, true);
      track.removeEventListener('focusin', onFocus);
      mark(null);
    };
  });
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
  startClock();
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
}

let settleHero;
const heroSettled = new Promise(resolve => (settleHero = resolve));

main().catch(err => {
  console.error('[portfolio]', err);
  document.querySelector('[data-intro]')?.remove();
  document.documentElement.classList.add('hero-ready');
  settleHero();
});
