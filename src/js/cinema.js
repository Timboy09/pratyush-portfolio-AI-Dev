// Cinema Mode: plays any reply as a film scene. Painted set with a slow push-in,
// letterbox bars, a title card, the character's real voice and word-timed subtitles.
import { DEFAULT_SCENE } from './characters.js';
import { getVoice } from './voice.js';
import { rollCall } from './slate.js';
import { duck, sfx } from './sound.js';
import { primeLoop, playLoop, stopLoop, loopStill } from './loops.js';
import { createDirector, grainTile, warmEar } from './director.js';

const $ = (s, r = document) => r.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const READ_RATE = 15; // characters per second when there is no audio to follow
const SPOKEN_CAP = 500; // the voice endpoint speaks at most this many characters

let run = 0, audio = null, raf = 0, ducking = false, stopProjector = () => {}, director = null, endTimer = 0;

/** Words grouped into subtitle lines. *Narration* is shown but carries no speaking time. */
function cues(text) {
  const words = [];
  text.split(/(\*[^*]+\*)/g).forEach((part) => {
    if (!part.trim()) return;
    const em = /^\*[^*]+\*$/.test(part);
    (em ? part.slice(1, -1) : part).split(/\s+/).filter(Boolean).forEach((w) => words.push({ w, em, weight: em ? 0 : w.length + 1 }));
  });
  let acc = 0;
  for (const x of words) { x.at = acc; acc += x.weight; }
  const lines = [];
  let cur = [];
  words.forEach((x, i) => {
    cur.push(x);
    const end = /[.!?।…]["'”)]*$/.test(x.w) || (x.em && !words[i + 1]?.em);
    if ((end && cur.length >= 3) || cur.length >= 9) { lines.push(cur); cur = []; }
  });
  if (cur.length) lines.push(cur);
  return { lines, total: acc };
}

function renderLine(box, line) {
  box.textContent = '';
  line.forEach((x) => {
    const s = document.createElement('span');
    s.textContent = x.w;
    if (x.em) s.className = 'sub-em';
    else if (/!["'”)]*$/.test(x.w)) s.className = 'sub-hit';
    x.el = s;
    box.append(s);
  });
}

function stop() {
  run++;
  cancelAnimationFrame(raf);
  if (audio) { audio.pause(); audio = null; }
  if (ducking) { duck(false); ducking = false; }
  stopProjector(); stopProjector = () => {};
  director?.stop();
  clearTimeout(endTimer);
  const v = document.querySelector('#cinema .cinema-loop');
  if (v) { stopLoop(v); v.classList.remove('is-live'); }
}

/**
 * @param c character (needs name, titleHi, id; scene fields optional)
 * @param text the reply to perform
 * @param body request body for /api/voice
 */
export async function playScene(c, text, body) {
  stop();
  const id = run;
  const d = $('#cinema');
  warmEar();
  const set = c.scene ? c : DEFAULT_SCENE;
  const img = $('.cinema-bg', d);
  const loop = $('.cinema-loop', d);
  if (set.loop) {
    // the still is the loop's own first frame, so the cross-fade into motion is invisible
    img.removeAttribute('srcset'); img.src = loopStill(set.loop, true);
    img.style.objectPosition = loop.style.objectPosition = set.loopPos;
    primeLoop(loop, set.loop);
    loop.dataset.loopActive = '1'; loop.dataset.loopFull = '1';
  } else {
    img.src = set.sceneSm; img.sizes = '120vw'; img.srcset = `${set.sceneSm} 1000w, ${set.scene} 2000w`;
    img.style.objectPosition = set.scenePos;
    loop.dataset.loopActive = '0';
  }
  $('.cinema-hi', d).textContent = c.titleHi || '';
  $('.cinema-name', d).textContent = c.name;
  $('.cinema-sr', d).textContent = text.replace(/\*/g, '');
  const sub = $('.cinema-sub', d);
  sub.textContent = '';
  const status = $('.cinema-status', d);
  status.textContent = 'Projector warming up…';
  d.classList.remove('is-rolling', 'is-ended', 'is-iris');
  d.style.setProperty('--c', c.color || '#e8261b');
  // the iris closes on the character: use the same focal point as the framing
  const [fx = '50%', fy = '45%'] = String(set.loop ? set.loopPos : set.scenePos || '50% 45%').split(/\s+/);
  d.style.setProperty('--fx', fx); d.style.setProperty('--fy', fy);
  d.classList.remove('is-leak'); void d.offsetWidth; d.classList.add('is-leak');
  if (!d.open) d.showModal();
  d.classList.add('is-open');
  if (set.loop) playLoop(loop, true);
  sfx.clap();
  setTimeout(() => sfx.whoosh(), 180);
  stopProjector = sfx.projector(0.05);
  director.start();

  const { lines, total } = cues(text);
  const voiceP = getVoice(`${c.id}::${text}`, body).catch(() => null);
  await sleep(reduce() ? 300 : 1700); // title card
  if (id !== run) return;
  // still recording? play the wait as the set call, with a slate on screen
  const scene = Math.max(1, (c.messages || []).filter((m) => m.role === 'assistant').length);
  const url = await rollCall(d, status, voiceP, { scene, name: c.name, alive: () => id === run });
  if (id !== run) return;
  d.classList.add('is-rolling');

  // One clock for both cases: audio time while it plays, then reading pace for anything left.
  let secPerUnit = 1 / READ_RATE;
  let clock;
  if (url) {
    audio = new Audio(url);
    await new Promise((r) => { audio.addEventListener('loadedmetadata', r, { once: true }); audio.addEventListener('error', r, { once: true }); });
    const spoken = Math.min(total, SPOKEN_CAP);
    if (Number.isFinite(audio.duration) && audio.duration > 0 && spoken) secPerUnit = audio.duration / spoken;
    director.listen(audio);
    duck(true); ducking = true;
    let endedAt = 0;
    audio.addEventListener('ended', () => { endedAt = performance.now(); if (ducking) { duck(false); ducking = false; } });
    try { await audio.play(); status.textContent = `Now playing · ${c.name}`; } catch { audio = null; }
    if (audio) clock = () => (endedAt ? audio.duration + (performance.now() - endedAt) / 1000 : audio.currentTime);
  }
  if (!clock) {
    status.textContent = url ? 'Tap to allow sound · subtitles only' : 'Voice unavailable · subtitles only';
    const t0 = performance.now();
    clock = () => (performance.now() - t0) / 1000;
  }

  let li = -1;
  const lineEnd = (i) => (lines[i + 1] ? lines[i + 1][0].at : total);
  const tick = () => {
    if (id !== run) return;
    const t = clock() / secPerUnit; // in weight units
    let i = lines.findIndex((_, k) => t < lineEnd(k));
    if (i === -1) i = lines.length - 1;
    if (i !== li) {
      li = i; renderLine(sub, lines[i]); sub.classList.remove('sub-in'); void sub.offsetWidth; sub.classList.add('sub-in');
      if (i > 0) director.cut(lines[i].map((x) => x.w).join(' '));
    }
    lines[i].forEach((x) => {
      const on = x.at <= t + 0.01;
      if (on && !x.el.classList.contains('on')) { x.el.classList.add('on'); if (!x.em) director.beat(/[!?]/.test(x.w)); }
    });
    if (clock() >= total * secPerUnit + 1.5 && (!audio || audio.ended)) { // hold the last line briefly, then iris out
      d.classList.add('is-iris');
      status.textContent = 'The End';
      sfx.whoosh?.();
      endTimer = setTimeout(() => { if (id === run) { d.classList.add('is-ended'); director.stop(); } }, reduce() ? 200 : 1500);
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  tick();
}

export function initCinema(replay) {
  const d = $('#cinema');
  director = createDirector(d);
  d.style.setProperty('--grain', `url(${grainTile()})`);
  d.addEventListener('close', () => { stop(); d.classList.remove('is-open', 'is-rolling', 'is-ended', 'is-iris', 'is-leak', 'is-slating'); d.querySelectorAll('.cine-slate').forEach((x) => x.remove()); });
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  $('.cinema-close', d).addEventListener('click', () => d.close());
  $('.cinema-again', d).addEventListener('click', () => replay?.());
}
