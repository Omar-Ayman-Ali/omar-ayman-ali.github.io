/**
 * Colour themes. The inline script in each page's <head> picks one before
 * first paint: the visitor's saved mode and theme, or their system's mode.
 * This runs the light/dark button and the theme menu, and follows the system
 * until they choose. Each mode remembers its own theme. Colours: theme.css.
 */

const THEMES = [
  { id: 'tokyo-night', name: 'Tokyo Night', mode: 'dark', swatch: ['#1a1b26', '#c0caf5', '#7aa2f7'] },
  { id: 'gruvbox', name: 'Gruvbox', mode: 'dark', swatch: ['#282828', '#d4be98', '#7daea3'] },
  { id: 'everforest', name: 'Everforest', mode: 'dark', swatch: ['#2d353b', '#d3c6aa', '#7fbbb3'] },
  { id: 'catppuccin-latte', name: 'Catppuccin Latte', mode: 'light', swatch: ['#eff1f5', '#4c4f69', '#1e66f5'] },
  { id: 'flexoki-light', name: 'Flexoki Light', mode: 'light', swatch: ['#fffcf0', '#100f0f', '#205ea6'] },
];

const root = document.documentElement;
const system = window.matchMedia('(prefers-color-scheme: dark)');

const load = key => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, value); } catch {}
};

/** The theme a mode uses: the saved one, else the first listed for it. */
const themeFor = mode =>
  THEMES.find(t => t.mode === mode && t.id === load(`palette-${mode}`)) ?? THEMES.find(t => t.mode === mode);

function apply(theme) {
  root.dataset.theme = theme.mode;
  root.dataset.palette = theme.id;

  const next = theme.mode === 'dark' ? 'light' : 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach(button => {
    button.setAttribute('aria-label', `Switch to ${next} mode`);
    button.title = `Switch to ${next} mode`;
  });
  document.querySelectorAll('[data-theme-id]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.themeId === theme.id));
  });
  const bg = getComputedStyle(root).getPropertyValue('--color-bg').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}

/* ---------------------------------------------------------------- menu ---- */

const picker = document.querySelector('[data-theme-pick]');
const menu = document.createElement('div');
menu.className = 'theme-menu';
menu.id = 'theme-menu';
menu.hidden = true;
menu.setAttribute('role', 'group');
menu.setAttribute('aria-label', 'Theme');
menu.append(...THEMES.map(theme => {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.themeId = theme.id;
  const swatch = document.createElement('span');
  swatch.className = 'theme-menu__swatch';
  swatch.append(...theme.swatch.map(colour => {
    const chip = document.createElement('span');
    chip.style.background = colour;
    return chip;
  }));
  button.append(theme.name, swatch);
  return button;
}));
picker?.after(menu);
picker?.setAttribute('aria-controls', menu.id);

function setMenu(open) {
  menu.hidden = !open;
  picker?.setAttribute('aria-expanded', String(open));
}

document.addEventListener('click', event => {
  const choice = event.target.closest('[data-theme-id]');
  if (choice) {
    // The menu stays open, so themes can be tried one after another.
    const theme = THEMES.find(t => t.id === choice.dataset.themeId);
    save('theme', theme.mode);
    save(`palette-${theme.mode}`, theme.id);
    apply(theme);
    return;
  }
  if (event.target.closest('[data-theme-toggle]')) {
    const mode = root.dataset.theme === 'dark' ? 'light' : 'dark';
    save('theme', mode);
    apply(themeFor(mode));
  }
  setMenu(Boolean(event.target.closest('[data-theme-pick]')) && menu.hidden);
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || menu.hidden) return;
  setMenu(false);
  picker.focus();
});

system.addEventListener('change', event => {
  if (!load('theme')) apply(themeFor(event.matches ? 'dark' : 'light'));
});

apply(themeFor(root.dataset.theme === 'dark' ? 'dark' : 'light'));
