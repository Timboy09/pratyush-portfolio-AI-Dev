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

/** Speak a line with a Live model. Returns { bytes, mime } like speak(); throws so callers can fall back. */
export async function speakLive({ text, voice, style }) {
  const words = text.split(/\s+/).filter(Boolean).length;
  let lastErr;
  for (const model of LIVE_MODELS) {
    try {
      const pcm = await once(model, { text, voice, style, timeoutMs: 45_000 });
      const secs = pcm.length / 48_000; // 24 kHz, 16-bit mono
      // Guard against a cut-off or improvised take: Hinglish lines run about 0.3 to 0.8 s a word.
      if (secs < words * 0.18 || secs > words * 1.3 + 3) throw new Error(`live take out of range (${secs.toFixed(1)}s for ${words} words)`);
      return { bytes: pcmToWav(pcm, 24_000), mime: 'audio/wav', model };
    } catch (err) { lastErr = err; }
  }
  throw new HttpError(502, `Live voice unavailable: ${lastErr?.message || 'unknown'}`);
}

/** One take with its transcript, for the studio-takes script (scripts/studio-takes.mjs). */
export async function liveTake({ model = LIVE_MODELS[0], text, voice, style }) {
  const { pcm, said } = await once(model, { text, voice, style, timeoutMs: 90_000, transcript: true });
  return { wav: pcmToWav(pcm, 24_000), secs: pcm.length / 48_000, said };
}
