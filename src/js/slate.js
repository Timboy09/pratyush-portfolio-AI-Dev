// The wait for a voice, played as a film set: a clapperboard slate while the take records,
// the set call in the scene player ("Roll sound… Speed… Camera rolling… Mark it… Action!"),
// and "Print it" when the take is in. Purely decorative: the real state lives on the buttons
// and the cinema status line, which screen readers already get.
import { sfx } from './sound.js';

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad = (n) => String(Math.floor(n)).padStart(2, '0');
/** Elapsed time as a film timecode, MM:SS:FF at 24 fps. */
export const tc = (ms) => { const t = Math.max(0, ms) / 1000; return `${pad(t / 60)}:${pad(t % 60)}:${pad((t * 24) % 24)}`; };

const CLAPPER = `<svg class="slate-clap" viewBox="0 0 24 20" aria-hidden="true">
  <g class="slate-stick"><path d="M2 6.2 21.4 1l.8 3L2.8 9.2z"/><path class="slate-stripes" d="M5 5.4l2.6 3M9.6 4.2l2.6 3M14.2 3l2.6 3M18.8 1.8l2.4 2.9"/></g>
  <rect x="2" y="9.6" width="20" height="9.4" rx="1"/><path class="slate-stripes" d="M5 9.6l3 3M10 9.6l3 3M15 9.6l3 3"/>
</svg>`;

/** Clock loop that stops by itself once its element leaves the page. */
function run(el, since, out) {
  // a reply's bubble may be built before it joins the page, so only stop once it has been seen and then left
  let seen = false; const born = performance.now();
  const step = () => {
    if (el.classList.contains('is-done')) return;
    if (el.isConnected) seen = true;
    else if (seen || performance.now() - born > 3000) return;
    out.textContent = tc(performance.now() - since);
    setTimeout(step, reduce() ? 1000 : 1000 / 12);
  };
  step();
}

/**
 * Small slate under a chat reply while its voice records.
 * `status` comes from voiceStatus(); scene is the reply's number in the conversation.
 */
export function chatSlate(host, status, { scene = 1 } = {}) {
  host.querySelector(':scope > .slate')?.remove();
  if (status.state !== 'recording') return;
  const el = document.createElement('div');
  el.className = 'slate';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `${CLAPPER}<span class="slate-txt">SC ${scene} · TK 1</span><span class="slate-rec">REC</span><span class="slate-tc">00:00:00</span>`;
  host.append(el);
  run(el, status.since ?? performance.now(), el.querySelector('.slate-tc'));
  status.promise.then(
    () => { if (!el.isConnected) return; el.classList.add('is-print', 'is-done'); el.querySelector('.slate-txt').textContent = 'Print it ✓'; setTimeout(() => el.classList.add('is-gone'), 1400); setTimeout(() => el.remove(), 2000); },
    () => { if (!el.isConnected) return; el.classList.add('is-ng', 'is-done'); el.querySelector('.slate-txt').textContent = 'NG · try Hear again'; setTimeout(() => el.remove(), 4000); },
  );
}

const CALLS = [[0, 'Roll sound…'], [1600, 'Speed'], [3200, 'Camera rolling'], [5000, 'Mark it'], [6800, 'Recording the take']];

/**
 * Scene player: if the voice is not in yet, show a full slate on screen and run the set call on the
 * status line until it lands, then "Action!" with the clap. Resolves to the voice URL (or null).
 */
export async function rollCall(d, statusEl, voiceP, { scene = 1, take = 1, name = '', alive = () => true } = {}) {
  d.querySelectorAll('.cine-slate').forEach((x) => x.remove());
  d.classList.remove('is-slating');
  const quick = await Promise.race([voiceP, new Promise((r) => setTimeout(() => r('…wait'), 60))]);
  if (quick !== '…wait') return quick; // take already in: no ceremony
  const frame = d.querySelector('.cinema-frame');
  const el = document.createElement('div');
  el.className = 'cine-slate';
  el.setAttribute('aria-hidden', 'true');
  const date = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  el.innerHTML = `<i class="cs-stick"></i><i class="cs-base"></i><dl>
    <div class="cs-2 cs-prod"><dt>Prod.</dt><dd>CineMachine</dd></div><div><dt>Scene</dt><dd>${scene}</dd></div><div><dt>Take</dt><dd>${take}</dd></div>
    <div class="cs-2"><dt>Artist</dt><dd>${name.replace(/[<&]/g, '')}</dd></div><div class="cs-2"><dt>Director</dt><dd>Pratyush Singh</dd></div>
  </dl><p class="cs-tc"><span class="slate-rec">REC</span><span class="cs-date">${date}</span><b>00:00:00</b></p>`;
  frame.append(el);
  d.classList.add('is-slating');
  const t0 = performance.now();
  run(el, t0, el.querySelector('.cs-tc b'));
  const timers = CALLS.map(([at, text]) => setTimeout(() => { statusEl.textContent = text; if (at && at < 6000) sfx.tick(); }, at));
  const url = await voiceP;
  timers.forEach(clearTimeout);
  if (!alive() || !el.isConnected) { el.remove(); d.classList.remove('is-slating'); return url; }
  el.classList.add('is-done');
  if (url) {
    statusEl.textContent = 'Action!';
    el.classList.add('is-clap');
    sfx.clap();
    await new Promise((r) => setTimeout(r, reduce() ? 150 : 650));
  }
  el.classList.add('is-gone');
  d.classList.remove('is-slating');
  setTimeout(() => el.remove(), 700);
  return url;
}
