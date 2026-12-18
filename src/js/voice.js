// Shared voice fetcher: one request per (character, line), cached as an object URL
// so 🔊 and 🎬 never pay for the same audio twice.
// Fixed lines (openings, Screen Test scenes) come from pre-recorded studio takes in /public/voice:
// no API call, no quota, and the same performance for every visitor (docs/VOICE-FREE.md).
import STUDIO from './studio.json';

const cache = new Map();
// /api/voice speaks only lines the character really said: /api/chat ends each reply with a signature
// (api/_lib/sign.js). Kept by the line's spoken form, so a Screen Test that re-joins a reply's sentences finds it too.
export const SIG_MARK = '\u001e';
const spoken = (t) => String(t || '').replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim();
const sigs = new Map();
/** Split a streamed /api/chat body into [reply so far, signature]. */
export function splitSig(raw) { const i = raw.indexOf(SIG_MARK); return i < 0 ? [raw, ''] : [raw.slice(0, i), raw.slice(i + 1).trim()]; }
/** Remember the signature of a line a character said. */
export function signed(text, sig) { if (sig) sigs.set(spoken(text), sig); }
// Cache keys use the line's spoken form, so a reply and a Screen Test that re-joins its sentences
// (New Faces' "Perform it") share one recording instead of making the visitor wait for a second.
const norm = (key) => { const i = key.indexOf('::'); return i < 0 ? key : `${key.slice(0, i)}::${spoken(key.slice(i + 2))}`; };
const started = new Map(); // key -> performance.now() when recording began (keeps a slate's clock steady across re-renders)
const settled = new Set(); // keys whose take is in

/** Where a line's voice stands: 'ready' (studio take or recorded), 'recording' (with its promise and start time) or 'none'. */
export function voiceStatus(key, body) {
  key = norm(key);
  if (body?.persona && STUDIO[`${body.persona}::${body.text}`]) return { state: 'ready' };
  if (settled.has(key)) return { state: 'ready' };
  if (cache.has(key)) return { state: 'recording', promise: cache.get(key), since: started.get(key) };
  return { state: 'none' };
}

// Cards on the free Live engine (engine: 'live' in api/_lib). Their replies start recording in the
// background as soon as the text lands, so 🔊 is usually ready by the time anyone clicks it. The
// locked cast (Bhai, Kaala, Coach) is never pre-recorded: their TTS chain has a small daily quota,
// so it is only spent on lines someone actually asks to hear.
const LIVE = new Set(['pandit', 'noor', 'dsouza', 'paati', 'moni', 'bhairon', 'asan']);

/** Start recording a reply in the background (Live cards only). Safe to call more than once. */
export function prewarm(key, body) {
  key = norm(key);
  if (!LIVE.has(body?.persona) || cache.has(key)) return;
  getVoice(key, body).catch(() => {});
}

/** Mark a 🔊 button once its audio is ready, if it is (or will be) cached. */
export function markReady(btn, key, body) {
  const take = body?.persona && STUDIO[`${body.persona}::${body.text}`];
  const p = take ? Promise.resolve() : cache.get(norm(key));
  p?.then(() => btn.classList.add('is-ready'), () => {});
}

/** The little VU meter shown while a line is being recorded or played. */
export const VU = '<i class="vu" aria-hidden="true"><b></b><b></b><b></b><b></b></i>';

export function getVoice(key, body) {
  const take = body?.persona && STUDIO[`${body.persona}::${body.text}`];
  if (take) return Promise.resolve(take);
  key = norm(key);
  if (cache.has(key)) return cache.get(key);
  started.set(key, performance.now());
  const p = (async () => {
    const sig = body.sig || sigs.get(spoken(body.text));
    const res = await fetch('/api/voice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, sig }) })
      .catch(() => { throw new Error("You're offline, so the booth can't record. Try again once you're connected."); });
    if (!res.ok) {
      const why = (await res.json().catch(() => ({}))).error;
      throw new Error(res.status === 403 ? "This line can't be voiced any more. Say something new and hear the reply."
        : res.status === 400 || res.status === 429 ? why || 'Voice failed' : 'The booth is busy for a moment. Press Hear again.');
    }
    return URL.createObjectURL(await res.blob());
  })();
  cache.set(key, p);
  p.then(() => settled.add(key), () => { cache.delete(key); started.delete(key); });
  return p;
}
