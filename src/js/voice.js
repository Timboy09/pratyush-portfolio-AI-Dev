// Shared voice fetcher: one request per (character, line), cached as an object URL
// so 🔊 and 🎬 never pay for the same audio twice.
const cache = new Map();

export function getVoice(key, body) {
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
