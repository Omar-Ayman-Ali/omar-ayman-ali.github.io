/**
 * Light and dark mode. The inline script in each page's <head> picks the theme
 * before first paint: the visitor's saved choice, or their system setting. This
 * wires up the button and follows the system until they choose.
 */

const root = document.documentElement;
const system = window.matchMedia('(prefers-color-scheme: dark)');

const saved = () => {
  try { return localStorage.getItem('theme'); } catch { return null; }
};

function apply(theme) {
  root.dataset.theme = theme;
  const next = theme === 'dark' ? 'light' : 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach(button => {
    button.setAttribute('aria-label', `Switch to ${next} mode`);
    button.title = `Switch to ${next} mode`;
  });
  const bg = getComputedStyle(root).getPropertyValue('--color-bg').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}

document.addEventListener('click', event => {
  if (!event.target.closest('[data-theme-toggle]')) return;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', next); } catch {}
  apply(next);
});

system.addEventListener('change', event => {
  if (!saved()) apply(event.matches ? 'dark' : 'light');
});

apply(root.dataset.theme === 'dark' ? 'dark' : 'light');
