import '@fontsource/yatra-one/400.css';
import '@fontsource/rozha-one/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import './styles/base.css';
import './styles/hero.css';
import './styles/sections.css';
import './styles/show.css';
import './styles/palace.css';
import { motionToggle, parallax, rain } from './js/hero.js';
import { renderPosters } from './js/showing.js';
import { initBooth, select } from './js/booth.js';
import { renderMachine, initCompare } from './js/machine.js';
import { initLiving } from './js/living.js';
import { initLoops } from './js/loops.js';
import { timecode } from './js/timecode.js';
import { initFactory } from './js/factory.js';
import { LINKS } from './js/config.js';
import { leader } from './js/leader.js';
import { initSound } from './js/sound.js';
import { initPalace } from './js/palace.js';

initSound();
leader();
initPalace();

const hero = document.querySelector('.hero');
const rainFx = rain(hero.querySelector('.rain'));
parallax(hero);
// the hero loop fills a wide screen: let it take the HD cut there; phones get the 1280 cut (data-loop-sharp)
{
  const heroLoop = hero.querySelector('video[data-loop]'), wide = matchMedia('(min-width: 761px)');
  const size = () => { heroLoop.dataset.loopFull = wide.matches ? '1' : '0'; };
  size(); wide.addEventListener('change', size);
}
motionToggle(document.getElementById('motion-toggle'), () => rainFx.sync());

renderPosters(document.getElementById('poster-track'), (id) => select(id, true));
initBooth();
const reel = document.getElementById('reel');
renderMachine(reel);
initCompare(reel);
initFactory();
initLiving();
initLoops();
timecode();

const contact = document.getElementById('contact-links');
const link = (href, label) => `<a class="btn btn--ghost" href="${href}" target="_blank" rel="noopener">${label}</a>`;
// Only real profile URLs are shown (a bare domain means "not set yet").
const real = (u) => { try { return new URL(u).pathname.replace(/\/$/, '').length > 0; } catch { return false; } };
const links = [
  LINKS.email && link(`mailto:${LINKS.email}`, 'Email me'),
  real(LINKS.linkedin) && link(LINKS.linkedin, 'LinkedIn ↗'),
  real(LINKS.github) && link(LINKS.github, 'GitHub ↗'),
  real(LINKS.kirdaar) && link(LINKS.kirdaar, 'Kirdaar on GitHub ↗'),
].filter(Boolean);
contact.innerHTML = links.map((l, i) => (i ? l : l.replace('btn--ghost', 'btn--hot'))).join('');
document.getElementById('year').textContent = new Date().getFullYear();
