// Live voice engine: the Gemini Live API (native audio) used as a voice actor in a booth.
// Why: on the free tier the TTS models stop after about 10 lines a day per project, and the
// fallbacks render the same voice differently. The Live models use the same 30 prebuilt voices,
// are free, and held up past 27 lines a day and 4 visitors at once in testing (docs/VOICE-FREE.md).
// Cards opt in with `engine: 'live'`; everyone else keeps the locked TTS chain in gemini.js.
import { HttpError, pcmToWav } from './gemini.js';

const WS = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';
// 2.5 native audio performs age and accent best; 3.1 Flash Live is faster and the backup.
// gemini-4-live is left out on purpose: it improvised lines instead of reading them.
export const LIVE_MODELS = (process.env.LIVE_MODELS || 'gemini-2.5-flash-native-audio-preview-12-2025,gemini-3.1-flash-live-preview').split(',');

const booth = (style) => 'You are a film voice actor in a recording booth. You never chat, answer, translate or add words. '
  + 'Each message is a script line: perform it aloud exactly as written, word for word, in natural Hinglish, and then stop. '
  + `Direction for your character: ${style || 'natural and warm'}.`;

function once(model, { text, voice, style, timeoutMs, transcript = false }) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let said = '';
    let settled = false;
    const ws = new WebSocket(`${WS}?key=${encodeURIComponent(process.env.GEMINI_API_KEY || '')}`);
    const finish = (err) => {
      if (settled) return;
      settled = true; clearTimeout(timer);
      try { ws.close(); } catch { /* already closed */ }
      if (err) return reject(err);
      resolve(transcript ? { pcm: Buffer.concat(chunks), said: said.trim() } : Buffer.concat(chunks));
    };
    const timer = setTimeout(() => finish(new Error('live timeout')), timeoutMs);
    ws.onopen = () => ws.send(JSON.stringify({ setup: {
      model: `models/${model}`,
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
      systemInstruction: { parts: [{ text: booth(style) }] },
      ...(transcript ? { outputAudioTranscription: {} } : {}),
    } }));
    ws.onmessage = async (ev) => {
      let m;
      try { m = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(await ev.data.arrayBuffer()).toString()); } catch { return; }
      if (m.setupComplete) return ws.send(JSON.stringify({ clientContent: { turns: [{ role: 'user', parts: [{ text }] }], turnComplete: true } }));
      for (const p of m.serverContent?.modelTurn?.parts || []) if (p.inlineData?.data) chunks.push(Buffer.from(p.inlineData.data, 'base64'));
      if (m.serverContent?.outputTranscription?.text) said += m.serverContent.outputTranscription.text;
      if (m.serverContent?.turnComplete) finish();
      if (m.error) finish(new Error(`live error ${JSON.stringify(m.error).slice(0, 160)}`));
    };
    ws.onerror = () => finish(new Error('live socket error'));
    ws.onclose = (e) => { if (!settled) finish(chunks.length ? null : new Error(`live closed ${e.code} ${e.reason || ''}`.trim())); };
  });
}

const wordCount = (t) => t.split(/\s+/).filter(Boolean).length;
// Hinglish lines run about 0.3 to 0.8 s a word; outside this range a take was cut off or improvised.
const plausible = (secs, words) => secs >= words * 0.18 && secs <= words * 1.3 + 3;
const GAP = Buffer.alloc(Math.round(24_000 * 0.3) * 2); // 0.3 s of silence between sentence groups

/**
 * Split a reply into sentence groups of 22+ words, at most 3 (one Live session each). The free tier
 * allows about 7 sessions at once per model, so 3 a reply lets two visitors speak at the same moment.
 * Groups stay whole sentences of 12+ words: a short question sent alone is sometimes answered, not read.
 */
export function sentenceGroups(text) {
  const total = wordCount(text);
  const size = Math.max(22, Math.ceil(total / 3));
  const sentences = text.match(/[^.!?।]+[.!?।]+["')\]]*|[^.!?।]+$/g)?.map((x) => x.trim()).filter(Boolean) || [text];
  // A very long sentence (no full stops) is split at commas so it can still be shared out.
  const pieces = sentences.flatMap((s) => (wordCount(s) > size * 1.5 ? s.split(/(?<=[,;:–—])\s+/) : [s]));
  const groups = [];
  for (const s of pieces) {
    const last = groups[groups.length - 1];
    if (last && wordCount(last) + wordCount(s) <= size) groups[groups.length - 1] = `${last} ${s}`;
    else groups.push(s);
  }
  // Fold a short tail (under 6 words) into the group before it so no session reads a fragment.
  // Fold any group under 12 words into its neighbour.
  for (let i = groups.length - 1; i >= 0 && groups.length > 1; i--) {
    if (wordCount(groups[i]) >= 12) continue;
    const [g] = groups.splice(i, 1);
    if (i > 0) groups[i - 1] += ` ${g}`; else groups[0] = `${g} ${groups[0]}`;
  }
  return groups;
}

/** One checked take of one group: plausible length, and the transcript says about as many words. */
async function checkedTake(model, line, deadline) {
  const words = wordCount(line.text);
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    const left = deadline - Date.now();
    if (left < 8_000) break;
    try {
      const { pcm, said } = await once(model, { ...line, timeoutMs: Math.min(30_000, left), transcript: true });
      const secs = pcm.length / 48_000;
      const ratio = said ? wordCount(said) / words : 1;
      if (!plausible(secs, words)) throw new Error(`live take out of range (${secs.toFixed(1)}s for ${words} words)`);
      if (ratio < 0.75 || ratio > 1.3) throw new Error(`live take off script (${wordCount(said)} of ${words} words)`);
      return pcm;
    } catch (err) {
      lastErr = err;
      if (/quota|1011|429/i.test(err.message)) break; // this model is full right now: move on, don't retry
    }
  }
  throw lastErr || new Error('live out of time');
}

/**
 * Speak a line with a Live model. Returns { bytes, mime } like speak(); throws so callers can fall back.
 * A long reply is split into sentence groups that are recorded at the same time and joined, which
 * roughly halves the wait (29 s to 14 s on a 59-word reply). All groups use the same model, so the
 * voice stays one rendering; if any group fails twice, the whole line moves to the next model.
 */
export async function speakLive({ text, voice, style }) {
  const deadline = Date.now() + 42_000; // inside the 60 s function limit, leaving room for the TTS fallback
  const groups = sentenceGroups(text);
  let lastErr;
  for (const model of LIVE_MODELS) {
    if (deadline - Date.now() < 8_000) break;
    try {
      const takes = await Promise.all(groups.map((g) => checkedTake(model, { text: g, voice, style }, deadline)));
      const pcm = Buffer.concat(takes.flatMap((t, i) => (i ? [GAP, t] : [t])));
      return { bytes: pcmToWav(pcm, 24_000), mime: 'audio/wav', model, groups: groups.length };
    } catch (err) { lastErr = err; }
  }
  throw new HttpError(502, `Live voice unavailable: ${lastErr?.message || 'out of time'}`);
}

/** One take with its transcript, for the studio-takes script (scripts/studio-takes.mjs). */
export async function liveTake({ model = LIVE_MODELS[0], text, voice, style }) {
  const { pcm, said } = await once(model, { text, voice, style, timeoutMs: 90_000, transcript: true });
  return { wav: pcmToWav(pcm, 24_000), secs: pcm.length / 48_000, said };
}
