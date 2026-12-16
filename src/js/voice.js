// Shared voice fetcher: one request per (character, line), cached as an object URL
// so 🔊 and 🎬 never pay for the same audio twice.
import { CHARACTERS } from './characters.js';

const cache = new Map();

// Each built-in character's opening line is pre-recorded (Gemini 3.8 Flash TTS via Ekly, with the
// delivery note sent as its own field), so the first thing a visitor hears is instant and needs no quota.
const norm = (t) => String(t).replace(/\*[^*]*\*/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();
const RECORDED = new Map(CHARACTERS.map((c) => [norm(c.opening), `/voice/${c.id}-opening.mp3`]));

export function getVoice(key, body) {
  if (cache.has(key)) return cache.get(key);
  const recorded = body?.persona && RECORDED.get(norm(body.text));
  if (recorded) { const p = Promise.resolve(recorded); cache.set(key, p); return p; }
  const p = (async () => {
    const res = await fetch('/api/voice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Voice failed');
    return URL.createObjectURL(await res.blob());
  })();
  cache.set(key, p);
  p.catch(() => cache.delete(key));
  return p;
}
