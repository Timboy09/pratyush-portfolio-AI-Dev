// New Faces: the screen-test page. Six new characters, kept apart from the locked main cast.
import '@fontsource/anton/400.css';
import '@fontsource/yatra-one/400.css';
import '@fontsource/rozha-one/400.css';
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import './styles/base.css';
import './styles/show.css';
import './styles/newfaces.css';
import { motionToggle } from './js/hero.js';
import { initSound, sfx } from './js/sound.js';
import { initLiving } from './js/living.js';
import { initScreenTest, playScene } from './js/screentest.js';
import { initBooth, openBooth } from './js/nf-chat.js';
import { FACES, RASAS, faceById } from './js/nf-data.js';
import { getVoice } from './js/voice.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const rasaOf = (key) => RASAS.find((r) => r.key === key);
const num = (i) => String(i + 1).padStart(2, '0');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- hero: the casting board ---------- */
$('#nf-board').innerHTML = FACES.map((f, i) => {
  const r = rasaOf(f.rasa);
  return `<li style="--c:${f.color};--i:${i}">
    <a class="nf-card" href="#${f.id}">
      <img src="${f.poster.sm}" width="480" height="640" alt="" decoding="async" ${i > 2 ? 'loading="lazy"' : 'fetchpriority="high"'} style="object-position:50% 20%" />
      <span class="nf-card-no">${num(i)}</span>
      <span class="nf-card-rasa"><b lang="hi">${r.hi}</b> ${r.en}</span>
      <span class="nf-card-name">${esc(f.name)}</span>
    </a>
  </li>`;
}).join('');

/* ---------- navarasa ---------- */
$('#nf-wheel').innerHTML = RASAS.map((r, i) => {
  const f = r.who && faceById(r.who);
  const inner = `<span class="nf-r-no">${num(i)}</span>
    <span class="nf-r-hi" lang="hi">${r.hi}</span>
    <span class="nf-r-en">${r.en}</span>
    <span class="nf-r-who">${f ? `<img src="${f.poster.sm}" alt="" width="40" height="40" loading="lazy" />${esc(f.name)}` : r.main ? `Main stage · ${esc(r.main)}` : 'Left empty, on purpose'}</span>`;
  if (f) return `<li class="nf-r" style="--c:${f.color}"><a href="#${f.id}">${inner}</a></li>`;
  if (r.main) return `<li class="nf-r nf-r--main"><a href="/#now-showing">${inner}</a></li>`;
  return `<li class="nf-r nf-r--empty" title="Disgust is the one rasa a companion should never make you feel.">${inner}</li>`;
}).join('');

/* ---------- the six chapters ---------- */
const LABEL = { world: ['Wide', 'the setup'], tender: ['Close', 'the turn'], peak: ['Peak', 'the button'] };
$('#cast').innerHTML = FACES.map((f, i) => {
  const r = rasaOf(f.rasa);
  const shot = (k) => f.scene.shots.find((s) => s.k === k);
  const frame = (k, img, w, h, letter) => {
    const s = k === 'poster' ? null : shot(k);
    const [a, b] = k === 'poster' ? ['Resting', 'the face at ease'] : LABEL[k];
    return `<figure class="nf-frame nf-frame--${k}">
      <img src="${img.sm}" srcset="${img.sm} ${w / 2}w, ${img.src} ${w}w" sizes="(max-width: 760px) 90vw, 40vw" width="${w}" height="${h}" loading="lazy" decoding="async" alt="" style="object-position:${k === 'poster' ? '50% 22%' : img.pos || '50% 45%'}" />
      <figcaption><span class="nf-frame-id">${num(i)}${letter}</span> <b>${a}</b> · ${b}${s ? `<q>${esc(s.text.split(/(?<=[.!?…])\s/)[0])}</q>` : ''}</figcaption>
    </figure>`;
  };
  return `<article class="nf-ch${i % 2 ? ' nf-ch--flip' : ''}" id="${f.id}" style="--c:${f.color}" aria-labelledby="${f.id}-name">
    <div class="nf-ch-world" data-depth-host>
      <img src="${f.world.sm}" srcset="${f.world.sm} 1000w, ${f.world.src} 2000w" sizes="100vw" width="2000" height="840" loading="lazy" decoding="async"
           data-depth="${f.world.depth}" data-focus=".5" data-strength=".022" style="object-position:${f.world.pos}" alt="${esc(f.alt)}" />
      <p class="nf-slate" aria-hidden="true"><span>Screen test</span><b>${num(i)}</b><span>${esc(f.place)}</span><span>${esc(f.light)}</span></p>
    </div>
    <div class="nf-ch-body">
      <div class="nf-ch-copy">
        <p class="nf-ch-rasa"><b lang="hi">${r.hi}</b><span>${r.en}</span></p>
        <h2 class="nf-ch-name" id="${f.id}-name"><span class="nf-ch-hi" lang="hi">${f.titleHi}</span>${esc(f.name)}</h2>
        <p class="nf-ch-meta">${esc(f.place)} · ${esc(f.light)}</p>
        <p class="nf-ch-log">${esc(f.logline)}</p>
        <blockquote class="nf-ch-line" style="--c:${f.color}"><p>“${esc(f.opening.split(/(?<=[.!?…])\s/).slice(0, 2).join(' '))}”</p></blockquote>
        <p class="nf-ch-note"><span>Director's note</span>${esc(f.note)}</p>
        <div class="nf-ch-btns">
          <button type="button" class="btn btn--hot" data-play="${f.id}">▶ Play “${esc(f.scene.title)}”</button>
          <button type="button" class="btn btn--ghost" data-talk="${f.id}">Talk to ${esc(f.short)}</button>
        </div>
      </div>
      <div class="nf-sheet" aria-label="Contact sheet: three faces of ${esc(f.name)}" role="group">
        ${frame('poster', f.poster, 900, 1200, 'A')}
        ${frame('tender', f.tender, 1600, 900, 'B')}
        ${frame('peak', f.peak, 1600, 900, 'C')}
      </div>
    </div>
  </article>`;
}).join('');

document.addEventListener('click', (e) => {
  const p = e.target.closest('[data-play]');
  if (p) { const f = faceById(p.dataset.play); playScene(f, f.scene.shots, f.scene.title); return; }
  const t = e.target.closest('[data-talk]');
  if (t) openBooth(t.dataset.talk);
});

// Voices take a few seconds to perform. Start one when a visitor rests on Play (or tabs to it),
// not on every pass of the cursor: the voice model has a per-minute quota.
let dwell = 0;
const warm = (b) => {
  if (!b || b.dataset.warm) return;
  b.dataset.warm = '1';
  const f = faceById(b.dataset.play); const text = f.scene.shots.map((s) => s.text).join(' ');
  getVoice(`nf:${f.id}::${text}`, { persona: f.id, text }).catch(() => { delete b.dataset.warm; });
};
document.addEventListener('pointerover', (e) => {
  const b = e.target.closest?.('[data-play]'); clearTimeout(dwell);
  if (b) dwell = setTimeout(() => warm(b), 450);
});
document.addEventListener('focusin', (e) => warm(e.target.closest?.('[data-play]')));

/* ---------- cold open: six faces cut past, then the title (once per session) ---------- */
function coldOpen() {
  const el = $('.nf-open');
  let seen = false;
  try { seen = sessionStorage.getItem('nf-open') === '1'; sessionStorage.setItem('nf-open', '1'); } catch { /* private mode */ }
  if (reduce || seen || location.hash) { el.remove(); return; }
  const reel = $('.nf-open-reel', el);
  reel.innerHTML = FACES.map((f) => `<img src="${f.poster.sm}" alt="" style="--c:${f.color}" />`).join('');
  const imgs = [...reel.children];
  document.documentElement.classList.add('nf-opening');
  let i = 0, t = 0;
  const done = () => {
    clearTimeout(t);
    el.classList.add('is-out');
    document.documentElement.classList.remove('nf-opening');
    setTimeout(() => el.remove(), 900);
    removeEventListener('keydown', done); el.removeEventListener('click', done);
  };
  const next = () => {
    imgs.forEach((im, k) => im.classList.toggle('is-on', k === i));
    if (i < imgs.length) { i++; t = setTimeout(next, 420); return; }
    el.classList.add('is-card');
    t = setTimeout(done, 1500);
  };
  addEventListener('keydown', done); el.addEventListener('click', done);
  Promise.race([Promise.all(imgs.map((im) => im.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 1200))]).then(next);
}

/* ---------- reveal chapters as they arrive ---------- */
function reveals() {
  const els = document.querySelectorAll('.nf-ch, .nf-r, .nf-steps li');
  if (reduce || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('nf-reveal');
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in'); io.unobserve(e.target);
    if (e.target.classList.contains('nf-ch')) sfx.whoosh?.();
  }), { rootMargin: '0px 0px -12% 0px' });
  els.forEach((el) => io.observe(el));
}

initSound();
motionToggle($('#motion-toggle'));
initScreenTest();
initBooth();
coldOpen();
reveals();
initLiving();
$('#year').textContent = new Date().getFullYear();
