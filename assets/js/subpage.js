/**
 * Pages below the portfolio: one per plugin, plus the shared header entrance
 * that activity.js uses too. The content is static HTML; this only adds motion.
 */

import { startMotion, waitForLibs } from './motion.js';

/** The header entrance, timed like the archive's. */
export function headerEntrance({ gsap, ease }, onDone) {
  const timeline = gsap.timeline({ paused: true, defaults: { ease } })
    .from('[data-hero-kicker]', { y: 20, opacity: 0, duration: 0.6 })
    .from('[data-line]', { yPercent: 135, duration: 1.2, stagger: 0.12 }, '-=0.3')
    .from('[data-hero-sub]', { y: 24, opacity: 0, duration: 0.8 }, '-=0.8')
    .from('[data-hero-cta] > *', { y: 20, opacity: 0, duration: 0.6, stagger: 0.08 }, '-=0.6');
  // The from-states are applied now, so the CSS hold on the header can lift.
  document.documentElement.classList.add('hero-ready');
  if (onDone) timeline.call(onDone);
  // Two frames, so this tick's setup is painted before the first frame.
  requestAnimationFrame(() => requestAnimationFrame(() => timeline.play()));
}

if (document.body.hasAttribute('data-plugin-page')) {
  waitForLibs()
    .then(() => startMotion({ onContext: headerEntrance }))
    .catch(err => {
      console.error('[plugin]', err);
      document.documentElement.classList.add('hero-ready');
    });
}
