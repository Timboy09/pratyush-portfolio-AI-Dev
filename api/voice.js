// POST /api/voice { persona|custom, text } -> audio/wav   (Gemini TTS)
import { speak } from './_lib/gemini.js';
import { clip, handle, rateLimit, readJSON } from './_lib/http.js';
import { resolvePersona } from './_lib/personas.js';
import { HttpError } from './_lib/gemini.js';

export const POST = handle(async (request) => {
  rateLimit(request, 'voice', 25);
  const b = await readJSON(request);
  const p = resolvePersona(b);
  if (!p) throw new HttpError(400, 'Unknown character');
  const text = clip(String(b.text || '').replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim(), 500);
  if (!text) throw new HttpError(400, 'Nothing to say');
  const { bytes, mime } = await speak({ text, voice: p.voice, style: p.voiceStyle });
  return new Response(bytes, { headers: { 'content-type': mime, 'cache-control': 'no-store' } });
});
