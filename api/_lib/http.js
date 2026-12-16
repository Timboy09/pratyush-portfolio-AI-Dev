import { HttpError } from './gemini.js';

// Best-effort per-instance rate limit. Serverless instances are short-lived, so pair this
// with Vercel Firewall rate limiting + a Google Cloud budget alert in production.
const hits = new Map();
const WINDOW_MS = 10 * 60 * 1000;

export function rateLimit(request, bucket, max) {
  const ip = (request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  const k = `${bucket}:${ip}`;
  const now = Date.now();
  const list = (hits.get(k) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= max) throw new HttpError(429, 'Easy there, bhidu. Too many requests; try again in a few minutes.');
  list.push(now);
  hits.set(k, list);
  if (hits.size > 5000) hits.clear();
}

export async function readJSON(request, maxBytes = 24_000) {
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, 'Request too large');
  try { return JSON.parse(text || '{}'); } catch { throw new HttpError(400, 'Invalid JSON'); }
}

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export function handle(fn) {
  return async (request) => {
    try {
      return await fn(request);
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 500;
      if (status >= 500) console.error(err);
      return json({ error: err.message || 'Something went wrong' }, status);
    }
  };
}

export const clip = (s, n) => String(s ?? '').slice(0, n);
