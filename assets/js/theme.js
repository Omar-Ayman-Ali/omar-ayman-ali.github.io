/**
 * Themes. The inline script in each page's <head> sets the saved theme before
 * first paint, or the default for the system's mode. This runs:
 *
 *   - the light/dark button, which switches between the last dark and the last
 *     light theme used, and follows the system until something is chosen;
 *   - the theme strip behind the palette button. Moving along it, by pointer,
 *     wheel or arrow keys, shows the whole site in each theme. A click or Enter
 *     keeps it; Escape, or a click elsewhere, goes back.
 */

import { THEMES } from './themes.js';

const DEFAULTS = { dark: 'tokyo-night', light: 'catppuccin-latte' };
const root = document.documentElement;
const system = window.matchMedia('(prefers-color-scheme: dark)');
const byId = id => THEMES.find(t => t.id === id);

const load = key => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, value); } catch {}
};

/** The theme a mode uses: the last one kept, else its default. */
const themeFor = mode => {
  const kept = byId(load(`palette-${mode}`));
  return kept?.mode === mode ? kept : byId(DEFAULTS[mode]);
};

function show(theme) {
  root.dataset.theme = theme.mode;
  root.dataset.palette = theme.id;

  const next = theme.mode === 'dark' ? 'light' : 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach(button => {
    button.setAttribute('aria-label', `Switch to ${next} mode`);
    button.title = `Switch to ${next} mode`;
  });
  // The browser's own toolbar takes the page colour too.
  const bg = getComputedStyle(root).getPropertyValue('--color-bg').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}

function keep(theme) {
  save('theme', theme.mode);
  save(`palette-${theme.mode}`, theme.id);
  show(theme);
}

let current = themeFor(root.dataset.theme === 'light' ? 'light' : 'dark');
show(current);

system.addEventListener('change', event => {
  if (load('theme')) return;
  current = themeFor(event.matches ? 'dark' : 'light');
  show(current);
});

/* --------------------------------------------------------------- strip ---- */

const button = document.querySelector('[data-theme-pick]');
const tappable = window.matchMedia('(max-width: 899px)');

const panel = document.createElement('div');
panel.className = 'themes';
panel.id = 'themes';
panel.hidden = true;
panel.setAttribute('role', 'group');
panel.setAttribute('aria-label', 'Themes');
panel.setAttribute('data-lenis-prevent', '');
panel.innerHTML = `
  <div class="themes__strip">${THEMES.map(t => `
    <button type="button" class="themes__item" tabindex="-1" aria-label="${t.name}">
      <img data-src="assets/img/themes/${t.id}.webp" width="480" height="270" alt="" draggable="false"><span>${t.name}</span>
    </button>`).join('')}
  </div>
  <p class="themes__foot"><b role="status"></b><span>Move left or right to look around. Click to keep it, Esc to go back.</span></p>`;

const strip = panel.querySelector('.themes__strip');
const items = [...panel.querySelectorAll('.themes__item')];
const label = panel.querySelector('b');
let at = 0;

function look(index) {
  at = index;
  items.forEach((item, i) => {
    item.classList.toggle('is-open', i === at);
    item.tabIndex = i === at ? 0 : -1;
    item.setAttribute('aria-pressed', String(i === at));
  });
  label.textContent = THEMES[at].name;
  show(THEMES[at]);
}

function open() {
  panel.querySelectorAll('img[data-src]').forEach(img => {
    img.src = img.dataset.src;
    img.removeAttribute('data-src');
  });
  panel.hidden = false;
  button.setAttribute('aria-expanded', 'true');
  look(THEMES.indexOf(current));
  items[at].focus({ preventScroll: true });
}

function close(choice) {
  if (panel.hidden) return;
  const hadFocus = panel.contains(document.activeElement);
  panel.hidden = true;
  button.setAttribute('aria-expanded', 'false');
  if (choice) {
    current = choice;
    keep(choice);
  } else {
    show(current);
  }
  if (hadFocus) button.focus({ preventScroll: true });
}

function step(by) {
  look((at + by + items.length) % items.length);
  items[at].focus({ preventScroll: true });
}

if (button) {
  document.querySelector('[data-nav]').after(panel);
  button.setAttribute('aria-controls', panel.id);
  button.setAttribute('aria-expanded', 'false');

  // The pointer's place along the strip picks the theme, not the item under
  // it: items move as they open, and would otherwise slide out from beneath it.
  strip.addEventListener('pointermove', event => {
    if (tappable.matches || event.pointerType === 'touch') return;
    const box = strip.getBoundingClientRect();
    const index = Math.floor(((event.clientX - box.left) / box.width) * items.length);
    const next = Math.max(0, Math.min(items.length - 1, index));
    if (next !== at) look(next);
  });

  let turned = 0;
  panel.addEventListener('wheel', event => {
    if (tappable.matches) return;
    event.preventDefault();
    turned += event.deltaY + event.deltaX;
    if (Math.abs(turned) < 60) return;
    step(Math.sign(turned));
    turned = 0;
  }, { passive: false });

  items.forEach((item, i) => item.addEventListener('click', event => {
    // A mouse click keeps what is being shown; a tap keeps what was tapped.
    const tapped = tappable.matches || event.pointerType === 'touch';
    if (tapped) look(i);
    close(THEMES[at]);
  }));

  // Tabbing out of the strip is the same as clicking elsewhere.
  panel.addEventListener('focusout', event => {
    if (event.relatedTarget && !panel.contains(event.relatedTarget) && event.relatedTarget !== button) close();
  });
}

document.addEventListener('click', event => {
  if (event.target.closest('[data-theme-toggle]')) {
    close();
    current = themeFor(current.mode === 'dark' ? 'light' : 'dark');
    keep(current);
  } else if (button && event.target.closest('[data-theme-pick]')) {
    if (panel.hidden) open();
    else close();
  } else if (!panel.contains(event.target)) {
    close();
  }
});

document.addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (!panel.hidden) {
    if (event.key === 'Escape') close();
    else if (event.key === 'ArrowLeft') step(-1);
    else if (event.key === 'ArrowRight') step(1);
    else if (event.key.toLowerCase() === 't') close();
    else return;
    event.preventDefault();
  } else if (button && event.key.toLowerCase() === 't' && !event.target.closest?.('input, textarea, select')) {
    event.preventDefault();
    open();
  }
});
