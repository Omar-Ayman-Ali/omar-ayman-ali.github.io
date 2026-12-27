/**
 * Every public project, in one strip per group. site.config.json holds the
 * groups (projectGroups) and what each project says about itself.
 */

import { startMotion, waitForLibs, drawIcons } from './motion.js';
import { $, el, projectFrom, paneStrip } from './panes.js';
import { headerEntrance } from './subpage.js';

async function main() {
  const config = await fetch('site.config.json').then(r => r.json());

  const open = new Map();
  $('[data-groups]').append(...config.projectGroups.map(group => {
    const projects = group.repos.map(name => projectFrom(config, name));
    const section = el('section', { class: 'show', 'data-panes': projects.length }, [
      el('h2', { class: 'show__title', text: group.title, 'data-reveal': '' }),
    ]);
    const openIn = paneStrip(section, projects, { label: group.title, heading: 'h3' });
    for (const p of projects) open.set(p.id, () => { openIn(p.id); section.scrollIntoView(); });
    return section;
  }));
  drawIcons();

  // An address ending in a project's name arrives with that pane open.
  const wanted = open.get(location.hash.slice(1));
  if (wanted) requestAnimationFrame(wanted);

  await waitForLibs();
  startMotion({ onContext: headerEntrance });
}

main().catch(err => {
  console.error('[projects]', err);
  document.documentElement.classList.add('hero-ready');
});
