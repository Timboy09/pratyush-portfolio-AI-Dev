// The Live Booth: streaming chat + long-term memory + voice + AI Censor Board.
import { CHARACTERS, DEFAULT_SCENE } from './characters.js';
import { getVoice, markReady, prewarm, signed, voiceStatus, VU } from './voice.js';
import { streamChat, load, save, pack, unpack } from './chat-stream.js';
import { chatSlate } from './slate.js';
import { playScene, initCinema } from './cinema.js';
import { duck, sfx } from './sound.js';
import { primeLoop, playLoop, stopLoop, initLoops } from './loops.js';

const $ = (s, r = document) => r.querySelector(s);
const state = { active: 'bhai', cast: new Map(), audio: null, lastScene: null };
const STORE = 'cm-booth-v1';

function initCast() {
  const kept = load(STORE);
  for (const c of CHARACTERS) {
    const t = unpack(kept.cast?.[c.id], [{ role: 'assistant', content: c.opening }]);
    t.messages[0] = { role: 'assistant', content: c.opening }; // always today's opening (it has a studio take)
    state.cast.set(c.id, { ...c, ...t });
  }
  for (const k of Array.isArray(kept.custom) ? kept.custom : []) {
    if (!k?.custom?.name || !k.id) continue;
    state.cast.set(k.id, customCard(k.id, k.custom, k.poster || {}, k.opening, k.openingSig, unpack(k, [])));
  }
  if (state.cast.has(kept.active)) state.active = kept.active;
}

/** Keep every conversation on this device (forged characters too), so a refresh loses nothing. */
function persist() {
  const cast = {}, custom = [];
  for (const c of state.cast.values()) {
    if (c.custom) custom.push({ id: c.id, custom: c.custom, poster: c.poster, opening: c.opening, openingSig: c.openingSig, ...pack(c.messages, c.facts) });
    else if (c.messages.length > 1 || c.facts.length) cast[c.id] = pack(c.messages, c.facts);
  }
  save(STORE, { active: state.active, cast, custom: custom.slice(-6) });
}

function customCard(id, persona, poster, opening, openingSig, kept) {
  signed(opening, openingSig);
  return {
    id, custom: persona, poster, openingSig, name: persona.name, short: persona.name.split(' ')[0], titleHi: poster.titleHi, title: poster.title,
    tagline: persona.tagline, lang: persona.language, color: poster.primary, accent: poster.accent,
    opening, chips: ['Tell me about yourself', 'What happened next?', 'Mera din kharab tha aaj'],
    messages: kept?.messages?.length ? kept.messages : [{ role: 'assistant', content: opening, sig: openingSig }], facts: kept?.facts || [],
  };
}

/** Add a character forged in the Factory. */
export function addCustom({ persona, poster, opening, openingSig }) {
  const id = `custom-${Date.now().toString(36)}`;
  state.cast.set(id, customCard(id, persona, poster, opening, openingSig));
  renderTickets();
  select(id, true);
}

const payload = (c) => (c.custom ? { custom: c.custom } : { persona: c.id });

/* ---------- rendering ---------- */
function renderTickets() {
  const box = $('#tickets');
  box.innerHTML = '';
  for (const c of state.cast.values()) {
    const b = document.createElement('button');
    b.type = 'button'; b.role = 'tab'; b.className = 'ticket'; b.dataset.id = c.id;
    b.setAttribute('aria-selected', String(c.id === state.active));
    b.tabIndex = c.id === state.active ? 0 : -1; // one Tab stop for the row; arrows move between characters
    b.style.setProperty('--c', c.color);
    b.innerHTML = `${c.imgSm ? `<img src="${c.imgSm}" alt="" width="48" height="64" loading="lazy" />` : `<span class="ticket-blank" aria-hidden="true">${(c.titleHi || c.name).slice(0, 2)}</span>`}
      <span class="ticket-text"><b></b><small></small></span>`;
    b.querySelector('b').textContent = c.name;
    b.querySelector('small').textContent = c.tagline || '';
    b.classList.toggle('is-new', !!c.unread);
    b.addEventListener('click', () => { if (c.id !== state.active) sfx.tear(); select(c.id); });
    box.append(b);
  }
}

function richText(el, text) {
  // *narration* becomes <em>; everything else is plain text (never innerHTML from the model)
  el.textContent = '';
  text.split(/(\*[^*]+\*)/g).forEach((part) => {
    if (!part) return;
    if (/^\*[^*]+\*$/.test(part)) { const em = document.createElement('em'); em.textContent = part.slice(1, -1); el.append(em); }
    else el.append(document.createTextNode(part));
  });
}

/** A reply's scene number on the slate: its place among the character's replies. */
const sceneNo = (c, idx) => c.messages.slice(0, idx + 1).filter((m) => m.role === 'assistant').length;

function bubble(msg, idx) {
  const c = state.cast.get(state.active);
  const li = document.createElement('li');
  li.className = `msg msg--${msg.role === 'assistant' ? 'char' : 'user'}`;
  const p = document.createElement('p');
  richText(p, msg.content);
  li.append(p);
  if (msg.role === 'assistant') {
    li.style.setProperty('--c', c.color);
    const tools = document.createElement('div');
    tools.className = 'msg-tools';
    tools.innerHTML = `<button type="button" class="tool tool--scene" data-act="scene" aria-label="Play this as a scene: voice and subtitles">🎬 <span>Play scene</span></button>
      <button type="button" class="tool" data-act="voice" aria-label="Hear ${c.short} say this">🔊 <span>Hear</span></button>
      <button type="button" class="tool" data-act="judge" aria-label="Send this reply to the AI Censor Board">⚖ <span>Censor board</span></button>`;
    tools.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.act === 'scene') scene(idx);
      if (btn.dataset.act === 'voice') voice(btn, idx);
      if (btn.dataset.act === 'judge') judge(btn, idx);
    });
    li.append(tools);
    const vKey = `${c.id}::${msg.content}`, vBody = { ...payload(c), text: msg.content };
    markReady(tools.querySelector('[data-act="voice"]'), vKey, vBody);
    chatSlate(li, voiceStatus(vKey, vBody), { scene: sceneNo(c, idx) });
  }
  return li;
}

function renderLog() {
  const c = state.cast.get(state.active);
  const log = $('#log');
  log.innerHTML = '';
  c.messages.forEach((m, i) => log.append(bubble(m, i)));
  if (c.typing) log.append(c.typing); // a reply still on its way: it keeps streaming into this bubble
  log.scrollTop = log.scrollHeight;
}

function renderMemory() {
  const c = state.cast.get(state.active);
  $('#memory-who').textContent = c.name;
  const list = $('#memory-list');
  list.innerHTML = '';
  if (!c.facts.length) { list.innerHTML = '<li class="memory-empty">Nothing yet. Tell them your name, your city, what\'s worrying you…</li>'; return; }
  c.facts.forEach((f, i) => {
    const li = document.createElement('li');
    li.textContent = f;
    if (i >= c.facts.length - (c._newFacts || 0)) li.classList.add('memory-new');
    list.append(li);
  });
  c._newFacts = 0;
}

function renderChips() {
  const c = state.cast.get(state.active);
  const box = $('#chips');
  box.innerHTML = '';
  for (const t of c.chips || []) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = t;
    b.addEventListener('click', () => send(t));
    box.append(b);
  }
}

export function select(id, scroll = false) {
  if (!state.cast.has(id)) return;
  state.active = id;
  const c = state.cast.get(id);
  c.unread = false;
  document.querySelectorAll('.ticket').forEach((t) => { const on = t.dataset.id === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on) t.classList.remove('is-new'); });
  toggleBusy(!!c.busy); renderReset();
  if (c.draft) { $('#msg').value = c.draft; c.draft = null; }
  persist();
  $('#screen-name').textContent = c.name;
  $('#screen-tag').textContent = c.lang || '';
  $('.screen').style.setProperty('--c', c.color);
  setWorld(c);
  renderLog(); renderMemory(); renderChips();
  if (scroll) $('#booth').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

/* ---------- actions ---------- */
async function send(text) {
  text = text.trim();
  const c = state.cast.get(state.active);
  if (!text || c.busy) return;
  sfx.tick();
  c.busy = new AbortController(); toggleBusy(true);
  c.messages.push({ role: 'user', content: text });
  renderLog();

  const li = document.createElement('li');
  li.className = 'msg msg--char msg--typing'; li.style.setProperty('--c', c.color);
  const p = document.createElement('p'); p.innerHTML = '<span class="typing" aria-label="typing"><i></i><i></i><i></i></span>';
  li.append(p); c.typing = li;
  const log = $('#log'); log.append(li); log.scrollTop = log.scrollHeight;
  const here = () => state.active === c.id;

  const t0 = performance.now();
  let reply = '', first = 0;
  try {
    const [said, sig] = await streamChat({ ...payload(c), messages: c.messages.slice(-16).map(({ role, content }) => ({ role, content })), memory: c.facts }, (so) => {
      if (!first) { first = performance.now() - t0; if (here()) $('#tm-ttft').textContent = `first token ${(first / 1000).toFixed(2)}s`; }
      richText(p, stripName(so, c.name));
      if (here()) log.scrollTop = log.scrollHeight;
    }, c.busy.signal);
    reply = stripName(said, c.name).trim() || '…';
    signed(reply, sig);
    c.messages.push({ role: 'assistant', content: reply, sig });
  } catch (err) {
    const last = c.messages.at(-1);
    if (last?.role === 'user' && last.content === text) c.messages.pop(); // let them retry the same line
    if (here()) $('#msg').value = text; else c.draft = text;
    if (!err.quiet || here()) toast(err.message);
  } finally {
    c.busy = null; c.typing = null; li.remove();
    if (here()) toggleBusy(false);
  }
  persist();
  if (!reply) { if (here()) renderLog(); return; }
  prewarm(`${c.id}::${reply}`, { ...payload(c), text: reply });
  if (here()) { renderLog(); renderReset(); }
  else { c.unread = true; document.querySelector(`.ticket[data-id="${c.id}"]`)?.classList.add('is-new'); }
  remember(c, text, reply);
}

const stripName = (t, name) => t.replace(new RegExp(`^\\s*\\**${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\**\\s*:\\s*`, 'i'), '');

async function remember(c, user, reply) {
  try {
    const res = await fetch('/api/memory', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ user, reply, facts: c.facts }) });
    if (!res.ok) return;
    const { facts } = await res.json();
    if (facts?.length) { c.facts.push(...facts); c.facts = c.facts.slice(-12); c._newFacts = facts.length; persist(); if (c.id === state.active) { renderMemory(); sfx.pen(); } }
  } catch { /* memory is best-effort */ }
}

async function voice(btn, idx) {
  const c = state.cast.get(state.active);
  if (state.audio) { state.audio.pause(); state.audio = null; }
  const label = btn.querySelector('span');
  const text = c.messages[idx].content;
  const idle = () => { btn.classList.remove('is-recording', 'is-playing'); label.textContent = 'Hear'; btn.querySelector('.vu')?.remove(); };
  btn.disabled = true; btn.classList.add('is-recording'); label.textContent = 'In the booth';
  if (!btn.querySelector('.vu')) btn.insertAdjacentHTML('beforeend', VU);
  try {
    const vKey = `${c.id}::${text}`, vBody = { ...payload(c), text };
    const pending = getVoice(vKey, vBody);
    const li = btn.closest('li');
    if (li && !li.querySelector(':scope > .slate')) chatSlate(li, voiceStatus(vKey, vBody), { scene: sceneNo(c, idx) });
    const url = await pending;
    const audio = new Audio(url);
    state.audio = audio;
    btn.classList.replace('is-recording', 'is-playing'); btn.classList.add('is-ready');
    label.textContent = 'Playing';
    duck(true);
    audio.addEventListener('ended', () => { idle(); duck(false); }, { once: true });
    audio.addEventListener('pause', () => { if (!audio.ended) { idle(); duck(false); } }, { once: true });
    await audio.play();
  } catch (e) { toast(e.message); idle(); }
  finally { btn.disabled = false; }
}

/** 🎬 Cinema Mode: the reply as a scene on the character's painted set. */
function scene(idx) {
  const c = state.cast.get(state.active);
  if (state.audio) { state.audio.pause(); state.audio = null; }
  const text = c.messages[idx].content;
  state.lastScene = () => playScene(c, text, { ...payload(c), text });
  state.lastScene();
}

/* ---------- the painted world behind the booth: a living loop per character ---------- */
function initWorld() {
  const box = $('#booth-world');
  const sets = [...CHARACTERS.map((c) => [c.id, c]), ['default', DEFAULT_SCENE]];
  for (const [id, c] of sets) {
    const world = document.createElement('div');
    world.className = 'world'; world.dataset.world = id;
    const img = document.createElement('img');
    img.alt = ''; img.decoding = 'async'; img.loading = 'lazy';
    if (c.loop) {
      img.dataset.src = `/loops/${c.loop}.webp`; // set when this world is shown: no one downloads all five
      world.style.setProperty('--pos', c.loopPos);
      const v = document.createElement('video');
      primeLoop(v, c.loop);
      v.dataset.loopActive = '0';
      world.append(img, v);
    } else {
      img.sizes = '100vw'; img.dataset.srcset = `${c.sceneSm} 1000w, ${c.scene} 2000w`; img.dataset.src = c.sceneSm;
      world.style.setProperty('--pos', c.scenePos);
      world.append(img);
    }
    box.append(world);
  }
  initLoops(box);
}

function setWorld(c) {
  const id = CHARACTERS.some((x) => x.id === c.id) ? c.id : 'default';
  document.querySelectorAll('#booth-world .world').forEach((w) => {
    const on = w.dataset.world === id;
    w.classList.toggle('on', on);
    const img = w.querySelector('img');
    if (on && img.dataset.src) { if (img.dataset.srcset) img.srcset = img.dataset.srcset; img.src = img.dataset.src; delete img.dataset.src; }
    const v = w.querySelector('video');
    if (!v) return;
    v.dataset.loopActive = on ? '1' : '0';
    if (on) playLoop(v); else stopLoop(v);
  });
}

async function judge(btn, idx) {
  const c = state.cast.get(state.active);
  const label = btn.querySelector('span');
  btn.disabled = true; label.textContent = 'Board in session…';
  try {
    const res = await fetch('/api/judge', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...payload(c), conversation: c.messages.slice(0, idx), reply: c.messages[idx].content, facts: c.facts }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Judge failed');
    showCertificate(c, c.messages[idx].content, data);
  } catch (e) { toast(e.message); }
  finally { btn.disabled = false; label.textContent = 'Censor board'; }
}

const LABELS = { in_character: 'In character', empathy: 'Empathy', memory: 'Memory', human_likeness: 'Human-likeness', narrative_pull: 'Narrative pull' };

function showCertificate(c, reply, d) {
  const keys = Object.keys(LABELS);
  const avg = keys.reduce((s, k) => s + d[k].score, 0) / keys.length;
  const grade = avg >= 4.2 ? 'U' : avg >= 3.2 ? 'U/A' : avg >= 2.2 ? 'A' : 'S';
  const body = $('#cert-body');
  body.innerHTML = `
    <p class="cert-film">Film: <b></b></p>
    <blockquote class="cert-quote"></blockquote>
    <table class="cert-table" role="table"><tbody role="rowgroup">${keys.map((k) => `<tr role="row"><th scope="row" role="rowheader">${LABELS[k]}</th><td role="cell"><span class="stars" role="img" aria-label="${d[k].score} out of 5">${'★'.repeat(d[k].score)}${'☆'.repeat(5 - d[k].score)}</span></td><td role="cell" class="why"></td></tr>`).join('')}</tbody></table>
    <div class="cert-foot"><div class="stamp" data-grade="${grade}" aria-label="Certified ${grade}">${grade}</div><p class="verdict"></p><p class="cert-avg">Mean score ${avg.toFixed(1)} / 5 · judged by an LLM with anchored rubrics (same rubrics as the Kirdaar eval harness)</p></div>`;
  body.querySelector('.cert-film b').textContent = c.name;
  body.querySelector('.cert-quote').textContent = reply;
  body.querySelectorAll('.why').forEach((td, i) => { td.textContent = d[keys[i]].why; });
  body.querySelector('.verdict').textContent = `“${d.verdict}”`;
  $('#cert').showModal();
  setTimeout(() => sfx.stamp(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520);
}

/** While a reply streams, Send becomes Stop (the composer's submit cancels it). */
function toggleBusy(b) {
  const btn = $('#send');
  btn.textContent = b ? 'Stop' : 'Send';
  btn.classList.toggle('is-stop', b);
  btn.setAttribute('aria-label', b ? 'Stop this reply' : 'Send');
  $('#msg').required = !b;
}

/** Reset memory: forget this character's conversation and what they remember (two taps, so it is never an accident). */
function renderReset() {
  const btn = $('#memory-reset'); if (!btn) return;
  const c = state.cast.get(state.active);
  clearTimeout(btn._h);
  btn.disabled = c.messages.length < 2 && !c.facts.length;
  btn.classList.remove('is-armed');
  btn.querySelector('span').textContent = 'Reset memory';
  btn.setAttribute('aria-label', `Reset memory: ${c.short || c.name} forgets this conversation`);
  btn.title = btn.disabled ? 'Nothing to forget yet' : `${c.short || c.name} forgets everything you've said`;
}

function initReset() {
  const btn = $('#memory-reset'); if (!btn) return;
  btn.addEventListener('click', () => {
    const c = state.cast.get(state.active);
    if (!btn.classList.contains('is-armed')) {
      btn.classList.add('is-armed'); btn.querySelector('span').textContent = 'Tap again to forget';
      btn.setAttribute('aria-label', `Confirm: ${c.short || c.name} forgets everything`);
      clearTimeout(btn._h); btn._h = setTimeout(renderReset, 3500); return;
    }
    c.busy?.abort();
    c.messages = c.messages.slice(0, 1); c.facts = [];
    persist(); renderLog(); renderMemory(); renderReset();
    toast(`${c.short || c.name} has forgotten everything. Fresh start.`);
    $('#msg')?.focus({ preventScroll: true });
  });
}

export function toast(text) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.role = 'status'; document.body.append(t); }
  t.textContent = text; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), Math.max(4200, text.length * 70));
}

function initMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = $('#mic');
  if (!SR) { mic.hidden = true; return; }
  let rec = null;
  mic.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    rec = new SR();
    rec.lang = 'en-IN'; rec.interimResults = true;
    mic.classList.add('live'); mic.setAttribute('aria-label', 'Stop listening');
    rec.onresult = (e) => { $('#msg').value = [...e.results].map((r) => r[0].transcript).join(' '); };
    rec.onend = () => { mic.classList.remove('live'); mic.setAttribute('aria-label', 'Speak your message'); rec = null; if ($('#msg').value.trim()) $('#composer').requestSubmit(); };
    rec.onerror = () => toast('Mic unavailable. Check browser permissions.');
    rec.start();
  });
}

export function initBooth() {
  initWorld(); initCast(); renderTickets(); select(state.active); initMic(); initReset();
  // tabs as tabs: arrow keys, Home and End move between characters
  $('#tickets').addEventListener('keydown', (e) => {
    const all = [...document.querySelectorAll('.ticket')]; const i = all.indexOf(document.activeElement);
    if (i < 0) return;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const j = step ? (i + step + all.length) % all.length : e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : -1;
    if (j < 0) return;
    e.preventDefault(); sfx.tear(); select(all[j].dataset.id); all[j].focus();
  });
  initCinema(() => state.lastScene?.());
  $('#composer').addEventListener('submit', (e) => {
    e.preventDefault();
    const c = state.cast.get(state.active);
    if (c.busy) { c.busy.abort(); return; }
    const v = $('#msg').value; $('#msg').value = ''; send(v);
  });
  $('#cert').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
}
