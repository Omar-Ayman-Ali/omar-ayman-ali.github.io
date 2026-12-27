/**
 * Projects as slanted panes: a strip with one pane open at a time, showing a
 * recording of the project, and its description beneath. Shared by the
 * portfolio (the featured projects) and projects.html (all of them).
 */

import { reducedMotion } from './motion.js';
import { play, prepare, watchNear } from './recording.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const el = (tag, attrs = {}, children = []) => {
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
    if (child == null || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
};

/**
 * One project, as site.config.json describes it (projects, keyed by repository
 * name). Anything it leaves out falls back to what GitHub says, when known.
 */
export function projectFrom(config, name, repo) {
  const details = config.projects?.[name.toLowerCase()] ?? {};
  return {
    ...details,
    id: details.demo?.split('/').pop() ?? name.toLowerCase(),
    title: details.title ?? repo?.name ?? name,
    kind: details.kind ?? repo?.language ?? 'Repository',
    description: details.description ?? repo?.description ?? '',
    url: repo?.url ?? `https://github.com/${config.handles.github}/${name}`,
  };
}

/**
 * Fills a section with a strip of these projects, the first one open.
 * Returns a function that opens a project by its id.
 */
export function paneStrip(section, projects, { label, heading = 'h2' }) {
  const shots = projects.map(p => p.demo && el('video', {
    muted: '', loop: '', playsinline: '', preload: 'none', width: 960, height: 600, 'aria-label': p.alt,
  }, [
    el('source', { src: `${p.demo}.webm`, type: 'video/webm' }),
    el('source', { src: `${p.demo}.mp4`, type: 'video/mp4' }),
  ]));
  // Browsers only let a video start by itself when it is muted, and the
  // attribute alone does not mute one made by a script.
  for (const video of shots) if (video) video.muted = true;

  const panes = projects.map((p, i) =>
    el('button', {
      type: 'button',
      class: 'pane',
      role: 'tab',
      id: `pane-${p.id}`,
      style: `--chars: ${p.title.length}`,
      'data-tab': (i % 3) + 1,
      'aria-controls': `about-${p.id}`,
      'aria-label': p.title,
    }, [
      el('span', { class: 'pane__shot' }, [shots[i]]),
      el('span', { class: 'pane__name', text: p.title }),
    ]),
  );

  const texts = projects.map(p =>
    el('article', { class: 'show__text', role: 'tabpanel', id: `about-${p.id}`, 'aria-labelledby': `pane-${p.id}` }, [
      el('div', {}, [
        el(heading, { text: p.title }),
        el('p', { class: 'show__kind', text: p.kind }),
      ]),
      el('p', { class: 'show__lead', text: p.description }),
      el('ul', {}, (p.does ?? []).map(t => el('li', { text: t }))),
      el('div', { class: 'hero__links' }, [
        p.page && el('a', { href: p.page, text: p.pageLabel ?? `Open ${p.title}` }),
        el('a', { href: p.url, target: '_blank', rel: 'noopener', 'aria-label': `${p.title} on GitHub`, text: 'GitHub' }),
      ]),
    ]),
  );

  const strip = el('div', { class: 'show__strip', role: 'tablist', 'aria-label': label, 'data-reveal': '' }, panes);
  section.append(strip, el('div', { class: 'show__texts' }, texts));

  const moves = () => window.gsap && !reducedMotion();
  let open = -1;

  // Only the open pane's recording plays, and only near the screen. Once it has
  // enough to play through, the others download, ready for the pointer.
  let near = false;
  const playOpen = () => {
    shots.forEach((video, i) => { if (i !== open || !near) video?.pause(); });
    if (!near) return;
    play(shots[open]);
  };
  const prepareRest = () => { if (near) shots.forEach(prepare); };
  watchNear(strip, isNear => {
    near = isNear;
    if (near) projects.forEach((p, i) => { if (shots[i] && !shots[i].poster) shots[i].poster = `${p.demo}.webp`; });
    playOpen();
  });
  shots.forEach(video => video?.addEventListener('canplaythrough', prepareRest, { once: true }));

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
    playOpen();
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
      prepare(shots[i]);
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

  show(0);
  return id => show(projects.findIndex(p => p.id === id));
}
