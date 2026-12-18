// Screen-test booth: talk to a New Face. Streams /api/chat, remembers facts through /api/memory
// (same Kirdaar pipeline as the main stage), and any reply can be voiced or performed as a scene.
import { faceById } from './nf-data.js';
import { getVoice, markReady, prewarm, signed, splitSig, voiceStatus, VU } from './voice.js';
import { chatSlate } from './slate.js';
import { duck, sfx } from './sound.js';
import { playScene, shotsFromReply } from './screentest.js';

const $ = (s, r = document) => r.querySelector(s);
const state = new Map(); // id -> { messages, facts }
let dlg, cur = null, busy = false, speaking = null;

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

function actions(li, text) {
  const face = faceById(cur);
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

function renderMemory() {
  const s = state.get(cur);
  const ul = $('.nb-mem', dlg);
  ul.innerHTML = s.facts.length ? s.facts.map((f) => `<li>${esc(f)}</li>`).join('') : '<li class="nb-mem-empty">Nothing yet. Tell them something about yourself.</li>';
}

async function send(text) {
  if (busy || !text.trim()) return;
  const s = state.get(cur); const face = faceById(cur);
  busy = true; dlg.classList.add('is-busy');
  bubble('user', text);
  s.messages.push({ role: 'user', content: text });
  const li = bubble('assistant'); li.classList.add('is-typing');
  const p = $('p', li); const log = $('.nb-log', dlg);
  log.scrollTop = log.scrollHeight;
  let reply = '';
  try {
    const res = await fetch('/api/chat', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ persona: face.id, messages: s.messages.slice(-16), memory: s.facts }),
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Error ${res.status}`);
    const reader = res.body.getReader(); const dec = new TextDecoder();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      reply += dec.decode(value, { stream: true });
      p.innerHTML = rich(splitSig(reply)[0]); log.scrollTop = log.scrollHeight;
    }
    const [said, sig] = splitSig(reply);
    reply = said.trim() || '…';
    signed(reply, sig);
    s.messages.push({ role: 'assistant', content: reply });
    li.classList.remove('is-typing');
    prewarm(`nf:${face.id}::${reply}`, { persona: face.id, text: reply });
    actions(li, reply);
    sfx.pen?.();
    // long-term memory, same tier-3 extraction as Kirdaar
    fetch('/api/memory', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ user: text, reply, facts: s.facts }) })
      .then((r) => (r.ok ? r.json() : null)).then((j) => { if (j?.facts && cur === face.id) { s.facts = j.facts; renderMemory(); } }).catch(() => {});
  } catch (err) {
    s.messages.pop(); li.remove();
    $('.nb-input', dlg).value = text;
    $('.nb-err', dlg).textContent = err.message || 'The projector jammed. Try again.';
  } finally {
    busy = false; dlg.classList.remove('is-busy');
  }
}

export function openBooth(id) {
  const face = faceById(id);
  cur = id;
  if (!state.has(id)) state.set(id, { messages: [{ role: 'assistant', content: face.opening }], facts: [] });
  const s = state.get(id);
  dlg.style.setProperty('--c', face.color);
  $('.nb-portrait', dlg).src = face.poster.sm;
  $('.nb-portrait', dlg).alt = face.alt;
  $('.nb-hi', dlg).textContent = face.titleHi;
  $('.nb-name', dlg).textContent = face.name;
  $('.nb-meta', dlg).textContent = `${face.place} · ${face.light}`;
  $('.nb-err', dlg).textContent = '';
  const log = $('.nb-log', dlg); log.textContent = '';
  s.messages.forEach((m) => { const li = bubble(m.role, m.content); if (m.role === 'assistant') actions(li, m.content); });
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
    const inp = $('.nb-input', dlg); const t = inp.value; inp.value = ''; $('.nb-err', dlg).textContent = '';
    send(t);
  });
  $('.nb-chips', dlg).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) send(b.textContent); });
  $('.nb-close', dlg).addEventListener('click', () => dlg.close());
  $('.nb-scene', dlg).addEventListener('click', () => { const f = faceById(cur); playScene(f, f.scene.shots, f.scene.title); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { if (speaking) { speaking.pause(); speaking = null; } });
}
