// Voice lines are signed. /api/chat (and /api/forge, for a forged character's opening) signs every line a character
// actually said; /api/voice speaks only signed lines. Without this, anyone could POST any text to /api/voice and get
// it back in a locked character's voice, and spend the day's small TTS quota doing it.
// The key is derived from GEMINI_API_KEY, which never leaves the server, so no new secret has to be configured.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { clip } from './http.js';

export const SIG_MARK = '\u001e'; // record separator: ends a streamed chat reply, followed by the line's signature

let key;
const secret = () => (key ??= createHmac('sha256', process.env.GEMINI_API_KEY || 'dev').update('cinemachine/voice-line/v1').digest());

// The same cleaning /api/voice applies before speaking, plus the "Name:" prefix the booth strips from replies.
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const voiceText = (t) => clip(String(t || '').replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim(), 500);
const canon = (p, t) => voiceText(String(t || '').replace(new RegExp(`^\\s*\\**${esc(p.name || '')}\\**\\s*:\\s*`, 'i'), ''));

// Who said it: a cast member by id, or a forged character by what makes its voice (name, voice, style).
const who = (body, p) => (body.custom ? `custom|${JSON.stringify([p.name, p.voice, p.voiceStyle])}` : `cast|${body.persona}`);

export function signLine(body, p, text) {
  return createHmac('sha256', secret()).update(`${who(body, p)}\n${canon(p, text)}`).digest('base64url').slice(0, 32);
}

export function verifyLine(body, p, text, sig) {
  if (typeof sig !== 'string' || sig.length !== 32) return false;
  const want = Buffer.from(signLine(body, p, text)), got = Buffer.from(sig);
  return got.length === want.length && timingSafeEqual(got, want);
}
