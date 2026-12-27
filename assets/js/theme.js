/**
 * Colour. The inline script in each page's <head> restores the visitor's mode
 * and hue before first paint. This runs the light/dark button, which follows
 * the system until used, and the colour control: moving the pointer across it
 * turns --hue, and theme.css mixes the whole site from that.
 */

const root = document.documentElement;
const system = window.matchMedia('(prefers-color-scheme: dark)');

const load = key => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, value); } catch {}
};

/** The browser's own toolbar takes the page colour too. */
function paintToolbar() {
  const bg = getComputedStyle(document.querySelector('[data-nav]')).backgroundColor;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}

/* ------------------------------------------------------- light and dark ---- */

function setMode(mode) {
  root.dataset.theme = mode;
  const next = mode === 'dark' ? 'light' : 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach(button => {
    button.setAttribute('aria-label', `Switch to ${next} mode`);
    button.title = `Switch to ${next} mode`;
  });
  paintToolbar();
}

document.addEventListener('click', event => {
  if (!event.target.closest('[data-theme-toggle]')) return;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  save('theme', next);
  setMode(next);
});

system.addEventListener('change', event => {
  if (!load('theme')) setMode(event.matches ? 'dark' : 'light');
});

/* -------------------------------------------------------------- colour ---- */

const control = document.querySelector('[data-hue]');
const input = control?.querySelector('input');

let hue = null;
let queued = false;
let saving;

/** Repaints at most once a frame, however fast the pointer moves. */
function setHue(value) {
  hue = Math.round(Math.max(0, Math.min(359, value)));
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    root.style.setProperty('--hue', hue);
    input.value = hue;
    clearTimeout(saving);
    saving = setTimeout(() => {
      save('hue', hue);
      paintToolbar();
    }, 150);
  });
}

if (control) {
  input.value = getComputedStyle(root).getPropertyValue('--hue');

  const fromPointer = event => {
    const box = control.getBoundingClientRect();
    setHue(((event.clientX - box.left) / box.width) * 360);
  };
  // A mouse only has to pass over it; a finger drags.
  control.addEventListener('pointermove', fromPointer);
  control.addEventListener('pointerdown', fromPointer);
  input.addEventListener('input', () => setHue(input.valueAsNumber));
}

setMode(root.dataset.theme === 'dark' ? 'dark' : 'light');
