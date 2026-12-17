// Screen Test: the New Faces scene player. A multi-shot version of Cinema Mode.
// A scene is a short shot list (wide, close, peak). One voice performs the whole scene, and the
// picture cuts to the next painting when the first word of that shot is spoken.
// Lessons from the iconic-scenes study, applied here:
//  - framing follows feeling: wide for the setup, close and slow on the quiet line, a lift on the peak
//  - light follows mood: each shot carries its own grade
//  - the listener is in the frame: close-ups are painted over the visitor's shoulder
import { getVoice } from './voice.js';
import { rollCall } from './slate.js';
import { duck, sfx } from './sound.js';
import { createDirector, grainTile, warmEar } from './director.js';

const $ = (s, r = document) => r.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const READ_RATE = 15;

// Camera and grade per kind of shot (translate % and scale, as the Director expects).
const FRAMING = {
  world: { shot: { x: 0, y: 0, s: 1.05 }, kick: 0, grade: 'none' },
  tender: { shot: { x: -0.8, y: -0.6, s: 1.13 }, kick: 0, grade: 'sepia(.12) brightness(.94) saturate(.95)' },
  peak: { shot: { x: 0.6, y: -0.4, s: 1.08 }, kick: 0.05, grade: 'brightness(1.06) saturate(1.08) contrast(1.04)' },
};

let d, director, run = 0, audio = null, raf = 0, ducking = false, stopProjector = () => {}, endTimer = 0, last = null;

function words(shots) {
  const out = [];
  shots.forEach((sh, si) => sh.text.split(/\s+/).filter(Boolean).forEach((w) => out.push({ w, si, weight: w.length + 1 })));
  let acc = 0;
  for (const x of out) { x.at = acc; acc += x.weight; }
  // subtitle lines: break on sentence ends or at 9 words, never across a cut
  const lines = []; let cur = [];
  out.forEach((x, i) => {
    cur.push(x);
    const end = /[.!?…]["'”)]*$/.test(x.w);
    const cut = out[i + 1] && out[i + 1].si !== x.si;
    if ((end && cur.length >= 3) || cur.length >= 9 || cut) { lines.push(cur); cur = []; }
  });
  if (cur.length) lines.push(cur);
  return { all: out, lines, total: acc };
}

function renderLine(box, line) {
  box.textContent = '';
  line.forEach((x) => {
    const s = document.createElement('span');
    s.textContent = x.w;
    if (/!["'”)]*$/.test(x.w)) s.className = 'sub-hit';
    x.el = s; box.append(s);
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
}

function cutTo(face, shot, first = false) {
  const kind = shot.k;
  const f = FRAMING[kind] || FRAMING.world;
  d.querySelectorAll('.st-shot').forEach((im) => im.classList.toggle('is-on', im.dataset.k === kind));
  const pos = face[kind].pos || '50% 45%';
  const [fx, fy] = pos.split(/\s+/);
  d.style.setProperty('--fx', fx); d.style.setProperty('--fy', fy);
  d.style.setProperty('--grade', f.grade);
  director.frame(f.shot, parseFloat(fx) / 100, parseFloat(fy) / 100, first ? 0 : f.kick);
  if (!first) sfx.whoosh?.();
}

/**
 * Play a scene.
 * @param face a FACES entry
 * @param shots [{k:'world'|'tender'|'peak', text}]
 * @param title shown on the title card under the name
 */
export async function playScene(face, shots, title = '') {
  stop();
  const id = run;
  last = { face, shots, title };
  warmEar();
  // load the shot paintings into the camera
  const cam = $('.cinema-cam', d);
  cam.querySelectorAll('.st-shot').forEach((n) => n.remove());
  const kinds = [...new Set(shots.map((s) => s.k))];
  kinds.forEach((k) => {
    const im = new Image();
    im.className = 'st-shot'; im.alt = ''; im.decoding = 'async'; im.dataset.k = k;
    im.srcset = `${face[k].sm} ${face[k].smW || 1000}w, ${face[k].src} ${face[k].w || 2000}w`; im.sizes = '120vw'; im.src = face[k].sm;
    im.style.objectPosition = face[k].pos || '50% 45%';
    cam.append(im);
  });
  $('.cinema-hi', d).textContent = face.titleHi;
  $('.cinema-name', d).textContent = face.name;
  $('.st-title', d).textContent = title ? `“${title}”` : '';
  const text = shots.map((s) => s.text).join(' ');
  $('.cinema-sr', d).textContent = text;
  const sub = $('.cinema-sub', d); sub.textContent = '';
  const status = $('.cinema-status', d);
  status.textContent = 'Projector warming up…';
  d.classList.remove('is-rolling', 'is-ended', 'is-iris');
  d.style.setProperty('--c', face.color);
  director.start();
  cutTo(face, shots[0], true);
  d.classList.remove('is-leak'); void d.offsetWidth; d.classList.add('is-leak');
  if (!d.open) d.showModal();
  d.classList.add('is-open');
  sfx.clap(); setTimeout(() => sfx.whoosh(), 180);
  stopProjector = sfx.projector(0.05);

  const { lines, total } = words(shots);
  const voiceP = getVoice(`nf:${face.id}::${text}`, { persona: face.id, text }).catch(() => null);
  await sleep(reduce() ? 300 : 1900); // title card
  if (id !== run) return;
  const take = Number(/take (\d+)/i.exec(title)?.[1]) || 1;
  const url = await rollCall(d, status, voiceP, { scene: 1, take, name: face.name, alive: () => id === run });
  if (id !== run) return;
  d.classList.add('is-rolling');

  let secPerUnit = 1 / READ_RATE, clock;
  if (url) {
    audio = new Audio(url);
    await new Promise((r) => { audio.addEventListener('loadedmetadata', r, { once: true }); audio.addEventListener('error', r, { once: true }); });
    if (Number.isFinite(audio.duration) && audio.duration > 0) secPerUnit = audio.duration / total;
    director.listen(audio);
    duck(true); ducking = true;
    let endedAt = 0;
    audio.addEventListener('ended', () => { endedAt = performance.now(); if (ducking) { duck(false); ducking = false; } });
    try { await audio.play(); status.textContent = `Screen test · ${face.name}`; } catch { audio = null; }
    if (audio) clock = () => (endedAt ? audio.duration + (performance.now() - endedAt) / 1000 : audio.currentTime);
  }
  if (!clock) {
    status.textContent = url ? 'Tap to allow sound · subtitles only' : 'Voice unavailable · subtitles only';
    const t0 = performance.now();
    clock = () => (performance.now() - t0) / 1000;
  }

  let li = -1, si = 0;
  const lineEnd = (i) => (lines[i + 1] ? lines[i + 1][0].at : total);
  const tick = () => {
    if (id !== run) return;
    const t = clock() / secPerUnit;
    let i = lines.findIndex((_, k) => t < lineEnd(k));
    if (i === -1) i = lines.length - 1;
    if (i !== li) {
      li = i; renderLine(sub, lines[i]);
      sub.classList.remove('sub-in'); void sub.offsetWidth; sub.classList.add('sub-in');
      const nsi = lines[i][0].si;
      if (nsi !== si) { si = nsi; cutTo(face, shots[si]); }
    }
    lines[i].forEach((x) => {
      if (x.at <= t + 0.01 && !x.el.classList.contains('on')) { x.el.classList.add('on'); director.beat(/[!?]/.test(x.w)); }
    });
    if (clock() >= total * secPerUnit + 1.6 && (!audio || audio.ended)) {
      d.classList.add('is-iris');
      status.textContent = 'समाप्त · The End';
      endTimer = setTimeout(() => { if (id === run) { d.classList.add('is-ended'); director.stop(); } }, reduce() ? 200 : 1500);
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  tick();
}

/** Turn a live reply into a three-shot scene: setup wide, middle close, last line on the peak. */
export function shotsFromReply(text) {
  const clean = text.replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim();
  const parts = clean.match(/[^.!?…]+[.!?…]*["'”)]*\s*/g)?.map((s) => s.trim()).filter(Boolean) || [clean];
  if (parts.length === 1) return [{ k: 'world', text: parts[0] }];
  if (parts.length === 2) return [{ k: 'world', text: parts[0] }, { k: /[!?]$/.test(parts[1]) ? 'peak' : 'tender', text: parts[1] }];
  const a = Math.ceil(parts.length / 3), b = Math.ceil((parts.length - a) / 2);
  return [
    { k: 'world', text: parts.slice(0, a).join(' ') },
    { k: 'tender', text: parts.slice(a, a + b).join(' ') },
    { k: 'peak', text: parts.slice(a + b).join(' ') },
  ].filter((s) => s.text);
}

export function initScreenTest() {
  d = $('#cinema');
  director = createDirector(d);
  d.style.setProperty('--grain', `url(${grainTile()})`);
  d.addEventListener('close', () => { stop(); d.classList.remove('is-open', 'is-rolling', 'is-ended', 'is-iris', 'is-leak', 'is-slating'); d.querySelectorAll('.cine-slate').forEach((x) => x.remove()); });
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  $('.cinema-close', d).addEventListener('click', () => d.close());
  $('.cinema-again', d).addEventListener('click', () => last && playScene(last.face, last.shots, last.title));
}
