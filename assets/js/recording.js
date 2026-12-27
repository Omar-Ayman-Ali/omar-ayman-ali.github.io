/**
 * The recordings of the projects: short, silent videos that loop like GIFs, but
 * are a fraction of the size and start playing before they have fully arrived.
 */

import { reducedMotion } from './motion.js';

/** Starts a recording. Visitors who ask for less motion keep its still. */
export function play(video) {
  if (!video || reducedMotion()) return;
  // Phones saving power refuse to play by themselves; the still stays then.
  video.play().catch(() => {});
}

/** Has a recording download before it is needed, so it starts at once. */
export function prepare(video) {
  if (!video || reducedMotion() || video.preload === 'auto') return;
  video.preload = 'auto';
}

/** Calls back whenever a recording's place comes near the screen, or leaves it. */
export function watchNear(node, onChange) {
  new IntersectionObserver(entries => onChange(entries.at(-1).isIntersecting), { rootMargin: '400px' })
    .observe(node);
}
