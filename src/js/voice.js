// Shared voice fetcher: one request per (character, line), cached as an object URL
// so 🔊 and 🎬 never pay for the same audio twice.
// Fixed lines (openings, Screen Test scenes) come from pre-recorded studio takes in /public/voice:
// no API call, no quota, and the same performance for every visitor (docs/VOICE-FREE.md).
import STUDIO from './studio.json';

const cache = new Map();

export function getVoice(key, body) {
  const take = body?.persona && STUDIO[`${body.persona}::${body.text}`];
  if (take) return Promise.resolve(take);
  if (cache.has(key)) return cache.get(key);
  const p = (async () => {
    const res = await fetch('/api/voice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Voice failed');
    return URL.createObjectURL(await res.blob());
  })();
  cache.set(key, p);
  p.catch(() => cache.delete(key));
  return p;
}
