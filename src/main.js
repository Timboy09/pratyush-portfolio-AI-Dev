import '@fontsource/anton/400.css';
import '@fontsource/yatra-one/400.css';
import '@fontsource/rozha-one/400.css';
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import './styles/base.css';
import './styles/hero.css';
import './styles/sections.css';
import { motionToggle, parallax, rain, skyline } from './js/hero.js';
import { renderPosters } from './js/showing.js';
import { initBooth, select } from './js/booth.js';
import { renderMachine } from './js/machine.js';
import { initFactory } from './js/factory.js';
import { LINKS } from './js/config.js';

const hero = document.querySelector('.hero');
skyline(hero.querySelector('.hero-skyline'));
const rainFx = rain(hero.querySelector('.rain'));
parallax(hero);
motionToggle(document.getElementById('motion-toggle'), () => rainFx.sync());

renderPosters(document.getElementById('poster-track'), (id) => select(id, true));
initBooth();
renderMachine(document.getElementById('reel'));
initFactory();

const contact = document.getElementById('contact-links');
const link = (href, label, hot) => `<a class="btn ${hot ? 'btn--hot' : 'btn--ghost'}" href="${href}" target="_blank" rel="noopener">${label}</a>`;
contact.innerHTML = [
  LINKS.email && link(`mailto:${LINKS.email}`, 'Email me', true),
  link(LINKS.linkedin, 'LinkedIn ↗', !LINKS.email),
  link(LINKS.github, 'GitHub ↗'),
  link(LINKS.kirdaar, 'Kirdaar repo ↗'),
].filter(Boolean).join('');
document.getElementById('year').textContent = new Date().getFullYear();
