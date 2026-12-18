// POST /api/voice { persona|custom, text } -> audio/wav
// Cards with engine 'live' (New Faces, Pandit) speak through the free Live API and fall back to the
// TTS chain. Every other card (Bhai, Kaala, Coach) keeps its locked TTS chain first and only uses the
// Live engine, with the same voice, when that chain is out of free quota, so it never goes silent.
import { speak } from './_lib/gemini.js';
import { speakLive } from './_lib/live.js';
import { clip, handle, rateLimit, readJSON } from './_lib/http.js';
import { resolvePersona } from './_lib/personas.js';
import { HttpError } from './_lib/gemini.js';
import { verifyLine } from './_lib/sign.js';

export const POST = handle(async (request) => {
  rateLimit(request, 'voice', 25);
  const b = await readJSON(request);
  const p = resolvePersona(b);
  if (!p) throw new HttpError(400, 'Unknown character');
  const text = clip(String(b.text || '').replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim(), 500);
  if (!text) throw new HttpError(400, 'Nothing to say');
  // only lines the character actually said (signed by /api/chat or /api/forge); fixed lines are static studio takes
  if (!verifyLine(b, p, b.text, b.sig)) throw new HttpError(403, 'That line was not in the script');
  const line = { text, voice: p.voice, style: p.voiceStyle };
  let out;
  if (p.engine === 'live') {
    try { out = { ...(await speakLive(line)), engine: 'live' }; } catch (err) { console.warn(err.message); }
  }
  if (!out) {
    try {
      out = { ...(await speak(line)), engine: 'tts' };
    } catch (err) {
      if (p.engine === 'live') throw err;
      try { out = { ...(await speakLive(line)), engine: 'live-fallback' }; } catch { throw err; }
    }
  }
  return new Response(out.bytes, { headers: { 'content-type': out.mime, 'cache-control': 'no-store', 'x-voice-engine': out.engine } });
});
