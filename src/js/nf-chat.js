// Screen-test booth: talk to a New Face. Streams /api/chat, remembers facts through /api/memory
// (same Kirdaar pipeline as the main stage), and any reply can be voiced or performed as a scene.
import { faceById } from './nf-data.js';
import { getVoice, markReady, prewarm, signed, voiceStatus, VU } from './voice.js';
import { streamChat, load, save, pack, unpack } from './chat-stream.js';
import { chatSlate } from './slate.js';
import { duck, sfx } from './sound.js';
import { playScene, shotsFromReply } from './screentest.js';

const $ = (s, r = document) => r.querySelector(s);
const state = new Map(); // id -> { messages, facts, busy, typing, draft }
const STORE = 'cm-newfaces-v1';
const kept = load(STORE);
let dlg, cur = null, speaking = null;

function persist() {
  const out = {};
  for (const [id, s] of state) if (s.messages.length > 1 || s.facts.length) out[id] = pack(s.messages, s.facts);
  save(STORE, { faces: out });
}

function talk(id) {
  if (!state.has(id)) {
    const f = faceById(id);
    const t = unpack(kept.faces?.[id], [{ role: 'assistant', content: f.opening }]);
    t.messages[0] = { role: 'assistant', content: f.opening }; // today's opening, which has a studio take
    state.set(id, t);
  }
  return state.get(id);
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const rich = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');

function bubble(role, text = '') {
  const li = document.createElement('li');
  li.className = `nb-msg nb-msg--${role === 'user' ? 'me' : 'them'}`;
  li.innerHTML = `<p>${rich(text)}</p>`;
  $('.nb-log', dlg).append(li);
  return li;
}

/** A reply's scene number on the slate: its place among the replies in the log. */
const sceneNo = (li) => [...li.parentElement.querySelectorAll('.nb-msg--them')].indexOf(li) + 1 || 1;

function actions(li, text, face) {
  const bar = document.createElement('div');
  bar.className = 'nb-acts';
  const key = `nf:${face.id}::${text}`; const body = { persona: face.id, text };
  bar.innerHTML = '<button type="button" class="nb-act" data-a="voice">🔊 Hear it</button><button type="button" class="nb-act" data-a="scene">🎬 Perform it</button>';
  bar.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'scene') { playScene(face, shotsFromReply(text), 'Screen test, take 2'); return; }
    if (speaking) { speaking.pause(); speaking = null; }
    const idle = () => { b.classList.remove('is-recording', 'is-playing'); b.textContent = '🔊 Hear it'; b.disabled = false; };
    b.disabled = true; b.classList.add('is-recording'); b.innerHTML = `In the booth ${VU}`;
    try {
      const pending = getVoice(key, body);
      if (!li.querySelector(':scope > .slate')) chatSlate(li, voiceStatus(key, body), { scene: sceneNo(li) });
      const url = await pending;
      const a = new Audio(url); speaking = a;
      duck(true);
      a.addEventListener('ended', () => { duck(false); idle(); }, { once: true });
      a.addEventListener('pause', () => { if (!a.ended) { duck(false); idle(); } }, { once: true });
      await a.play();
      b.classList.replace('is-recording', 'is-playing'); b.classList.add('is-ready');
      b.innerHTML = `Playing ${VU}`;
    } catch { b.classList.remove('is-recording'); b.textContent = 'Voice unavailable'; b.disabled = false; }
  });
  li.append(bar);
  markReady(bar.querySelector('[data-a="voice"]'), key, body);
  chatSlate(li, voiceStatus(key, body), { scene: sceneNo(li) });
}

function renderMemory(fresh = false) {
  const s = state.get(cur);
  const ul = $('.nb-mem', dlg);
  ul.innerHTML = s.facts.length ? s.facts.map((f) => `<li>${esc(f)}</li>`).join('') : '<li class="nb-mem-empty">Nothing yet. Tell them something about yourself.</li>';
  const n = $('.nb-memcount', dlg);
  n.textContent = s.facts.length ? `· ${s.facts.length}` : '';
  if (fresh) { n.classList.remove('is-new'); void n.offsetWidth; n.classList.add('is-new'); }
  const r = $('.nb-reset', dlg);
  r.hidden = s.messages.length < 2 && !s.facts.length; r.textContent = 'Start over'; r.classList.remove('is-armed');
}

/** While a reply streams, Send becomes Stop. */
function showBusy(on) {
  dlg.classList.toggle('is-busy', on);
  const b = $('.nb-send', dlg);
  b.textContent = on ? 'Stop' : 'Send'; b.setAttribute('aria-label', on ? 'Stop this reply' : 'Send');
}

async function send(text) {
  const id = cur, f = faceById(id), s = talk(id);
  if (s.busy || !text.trim()) return;
  s.busy = new AbortController(); showBusy(true);
  const mine = bubble('user', text);
  s.messages.push({ role: 'user', content: text });
  const li = bubble('assistant'); li.classList.add('is-typing'); s.typing = li;
  const p = $('p', li); const log = $('.nb-log', dlg);
  const here = () => cur === id && dlg.open;
  log.scrollTop = log.scrollHeight;
  let reply = '';
  try {
    const [said, sig] = await streamChat({ persona: f.id, messages: s.messages.slice(-16).map(({ role, content }) => ({ role, content })), memory: s.facts }, (so) => {
      p.innerHTML = rich(so); if (here()) log.scrollTop = log.scrollHeight;
    }, s.busy.signal);
    reply = said.trim() || '…';
    signed(reply, sig);
    s.messages.push({ role: 'assistant', content: reply, sig });
    li.classList.remove('is-typing');
    prewarm(`nf:${f.id}::${reply}`, { persona: f.id, text: reply });
    actions(li, reply, f);
    sfx.pen?.();
    // long-term memory, same tier-3 extraction as Kirdaar
    fetch('/api/memory', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ user: text, reply, facts: s.facts }) })
      .then((r) => (r.ok ? r.json() : null)).then((j) => { if (j?.facts) { s.facts = [...s.facts, ...j.facts].slice(-12); persist(); if (here()) renderMemory(true); } }).catch(() => {});
  } catch (err) {
    const last = s.messages.at(-1);
    if (last?.role === 'user' && last.content === text) s.messages.pop();
    li.remove(); mine.remove();
    if (here()) { $('.nb-input', dlg).value = text; $('.nb-err', dlg).textContent = err.message; } else s.draft = text;
  } finally {
    s.busy = null; s.typing = null;
    if (cur === id) showBusy(false);
    persist();
    if (here()) renderMemory();
  }
}

export function openBooth(id) {
  const face = faceById(id);
  cur = id;
  const s = talk(id);
  dlg.style.setProperty('--c', face.color);
  $('.nb-portrait', dlg).src = face.poster.sm;
  $('.nb-portrait', dlg).alt = face.alt;
  $('.nb-hi', dlg).textContent = face.titleHi;
  $('.nb-name', dlg).textContent = face.name;
  $('.nb-meta', dlg).textContent = `${face.place} · ${face.light}`;
  $('.nb-err', dlg).textContent = '';
  const log = $('.nb-log', dlg); log.textContent = '';
  s.messages.forEach((m) => { const li = bubble(m.role, m.content); if (m.role === 'assistant') actions(li, m.content, face); });
  if (s.typing) log.append(s.typing); // a reply still on its way keeps streaming into its bubble
  showBusy(!!s.busy);
  if (s.draft) { $('.nb-input', dlg).value = s.draft; s.draft = null; }
  if (matchMedia('(max-width: 760px)').matches) $('.nb-memwrap', dlg).open = false;
  $('.nb-chips', dlg).innerHTML = face.chips.map((c) => `<button type="button" class="chip">${esc(c)}</button>`).join('');
  renderMemory();
  if (!dlg.open) dlg.showModal();
  sfx.tear?.();
  log.scrollTop = log.scrollHeight;
  $('.nb-input', dlg).focus();
}

export function initBooth() {
  dlg = $('#nf-booth');
  $('.nb-form', dlg).addEventListener('submit', (e) => {
    e.preventDefault();
    const busy = talk(cur).busy;
    if (busy) { busy.abort(); return; }
    const inp = $('.nb-input', dlg); const t = inp.value; inp.value = ''; $('.nb-err', dlg).textContent = '';
    send(t);
  });
  $('.nb-chips', dlg).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) send(b.textContent); });
  // the memory list folds away on phones only
  $('.nb-memwrap > summary', dlg).addEventListener('click', (e) => { if (!matchMedia('(max-width: 760px)').matches) e.preventDefault(); });
  const reset = $('.nb-reset', dlg);
  reset.addEventListener('click', () => {
    if (!reset.classList.contains('is-armed')) {
      reset.classList.add('is-armed'); reset.textContent = 'Forget it all?';
      clearTimeout(reset._h); reset._h = setTimeout(() => renderMemory(), 3500); return;
    }
    const s = talk(cur); s.busy?.abort();
    s.messages = s.messages.slice(0, 1); s.facts = [];
    persist(); openBooth(cur);
  });
  $('.nb-close', dlg).addEventListener('click', () => dlg.close());
  $('.nb-scene', dlg).addEventListener('click', () => { const f = faceById(cur); playScene(f, f.scene.shots, f.scene.title); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { if (speaking) { speaking.pause(); speaking = null; } });
}
