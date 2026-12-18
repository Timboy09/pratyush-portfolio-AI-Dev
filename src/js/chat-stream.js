// One way to talk to /api/chat for both booths. It streams the reply and gives up on a line that
// goes quiet, so "Typing…" never hangs. A Stop button can cancel it, and failures come back as
// words a visitor can act on. Conversations are kept on this device, so a refresh, a back
// button or tomorrow's visit picks up where they left off.
import { signed, splitSig } from './voice.js';

const FIRST_BYTE = 30_000; // the model has this long to start talking…
const QUIET = 20_000; //      …and may then pause this long between words

/** Stream a reply. Calls onText with the text so far; resolves to [reply, signature]. */
export async function streamChat(body, onText, stop) {
  const ac = new AbortController();
  const cancel = () => ac.abort('stop');
  stop?.addEventListener('abort', cancel);
  let timer;
  const wait = (ms) => { clearTimeout(timer); timer = setTimeout(() => ac.abort('stall'), ms); };
  wait(FIRST_BYTE);
  let raw = '';
  try {
    const res = await fetch('/api/chat', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ac.signal,
    });
    if (!res.ok) throw Object.assign(new Error((await res.json().catch(() => ({}))).error || ''), { status: res.status });
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    for (;;) {
      wait(QUIET);
      const { value, done } = await reader.read();
      if (done) break;
      raw += dec.decode(value, { stream: true });
      onText(splitSig(raw)[0]);
    }
    return splitSig(raw);
  } catch (err) {
    throw friendly(err, ac.signal.reason);
  } finally {
    clearTimeout(timer);
    stop?.removeEventListener('abort', cancel);
  }
}

const BACK = 'Your message is back in the box';
function friendly(err, reason) {
  const e = (text, quiet = false) => Object.assign(new Error(text), { quiet });
  if (reason === 'stop') return e(`Cut. ${BACK}.`, true);
  if (reason === 'stall') return e(`The line went quiet. ${BACK}: press Send to try again.`);
  if (!navigator.onLine || err instanceof TypeError) return e(`You're offline. ${BACK}; send it once you're connected.`);
  if (err.status === 429) return e(err.message || 'Too many messages at once. Give it a minute.');
  if (err.status >= 500 || !err.message) return e(`The projector jammed for a second. ${BACK}: press Send to try again.`);
  return e(err.message);
}

/* ---------- kept on this device ---------- */
const MAX_LINES = 40;

/** Load a saved store ({} when there is none or storage is off). */
export function load(name) {
  try { return JSON.parse(localStorage.getItem(name) || '{}') || {}; } catch { return {}; }
}

export function save(name, data) {
  try { localStorage.setItem(name, JSON.stringify(data)); } catch { /* private mode or full: talk still works */ }
}

/** A conversation as stored: the last lines, with their voice signatures, and the facts. */
export const pack = (messages, facts) => ({ messages: messages.slice(-MAX_LINES), facts: facts.slice(-12) });

/** Restore stored lines, re-arming their voice signatures. Falls back to `fresh` when there are none. */
export function unpack(saved, fresh) {
  const messages = Array.isArray(saved?.messages) ? saved.messages.filter((m) => m && typeof m.content === 'string' && (m.role === 'user' || m.role === 'assistant')) : [];
  if (!messages.length) return { messages: fresh, facts: [] };
  for (const m of messages) if (m.sig) signed(m.content, m.sig);
  return { messages, facts: Array.isArray(saved.facts) ? saved.facts.filter((f) => typeof f === 'string').slice(-12) : [] };
}
