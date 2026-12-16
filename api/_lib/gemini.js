// Minimal Gemini REST client used by every /api function.
// The key lives only in the server environment (GEMINI_API_KEY); it never reaches the browser.
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export const MODELS = {
  chat: (process.env.CHAT_MODELS || 'gemini-3.1-flash-lite,gemini-3.5-flash').split(','),
  tts: (process.env.TTS_MODELS || 'gemini-3.8-flash-lite-tts,gemini-3.1-flash-tts-preview,gemini-2.5-flash-preview-tts').split(','),
  image: (process.env.IMAGE_MODELS || 'gemini-nano-banana-3').split(','),
};

function key() {
  const k = process.env.GEMINI_API_KEY;
  if (!k) throw new HttpError(500, 'Server is missing GEMINI_API_KEY');
  return k;
}

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const RETRYABLE = new Set([429, 500, 503, 504]);

async function post(model, method, body, { signal, query = '' } = {}) {
  return fetch(`${BASE}/${model}:${method}${query}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key() },
    body: JSON.stringify(body),
    signal,
  });
}

/** Try each model in order; move on when one is overloaded or out of quota. */
async function withFallback(models, fn) {
  let last;
  for (const model of models) {
    const res = await fn(model);
    if (res.ok) return { res, model };
    last = { status: res.status, text: await res.text() };
    if (!RETRYABLE.has(res.status)) break;
  }
  const quota = last?.status === 429;
  throw new HttpError(quota ? 429 : 502, quota
    ? 'The AI is resting (free-tier quota reached). Try again in a little while.'
    : `Upstream error ${last?.status}: ${(last?.text || '').slice(0, 200)}`);
}

const cfg = (extra = {}) => ({ temperature: 0.9, maxOutputTokens: 400, thinkingConfig: { thinkingLevel: 'minimal' }, ...extra });

export function toContents(messages) {
  return messages
    .filter((m) => m && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
}

/** Streamed text as an async iterator of string deltas. */
export async function* streamText({ system, messages, config, signal }) {
  const body = { systemInstruction: { parts: [{ text: system }] }, contents: toContents(messages), generationConfig: cfg(config) };
  const { res } = await withFallback(MODELS.chat, (m) => post(m, 'streamGenerateContent', body, { signal, query: '?alt=sse' }));
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      try {
        const parts = JSON.parse(line.slice(5)).candidates?.[0]?.content?.parts || [];
        for (const p of parts) if (p.text && !p.thought) yield p.text;
      } catch { /* partial or keep-alive line */ }
    }
  }
}

/** One-shot JSON generation with a response schema. */
export async function generateJSON({ system, prompt, schema, config }) {
  const body = {
    systemInstruction: system ? { parts: [{ text: system }] } : undefined,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: cfg({ temperature: 0.4, maxOutputTokens: 1200, responseMimeType: 'application/json', responseSchema: schema, ...config }),
  };
  const { res } = await withFallback(MODELS.chat, (m) => post(m, 'generateContent', body));
  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
  try { return JSON.parse(text); } catch { throw new HttpError(502, 'Model returned invalid JSON'); }
}

/** Speech: returns { bytes: Uint8Array, mime } — always WAV for the browser. */
/**
 * The TTS model takes one text prompt. Gluing the delivery note onto the line ("Say this like…: line")
 * made it read the note aloud and "correct" the Hinglish, so the note and the transcript are kept
 * in separate, labelled sections and the model is told to speak only the transcript, verbatim.
 */
export function ttsPrompt(text, style) {
  const delivery = String(style || '').replace(/^\s*(say|read|speak)( this| it)?\s*/i, '').replace(/[:.\s]+$/, '');
  return [
    "### DIRECTOR'S NOTES (never read these aloud)",
    delivery && `Delivery: ${delivery}.`,
    'Language: the transcript may be Hinglish (Hindi written in Roman letters) mixed with English. Pronounce Hindi words as a native Hindi speaker would, with an Indian accent.',
    'Speak the transcript exactly as written. Do not translate it, explain it, repeat it or add any words.',
    '',
    '### TRANSCRIPT',
    text,
  ].filter((l) => l !== false && l !== '').join('\n').replace('### TRANSCRIPT', '\n### TRANSCRIPT');
}

export async function speak({ text, voice, style }) {
  const body = {
    contents: [{ parts: [{ text: ttsPrompt(text, style) }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
  };
  const { res } = await withFallback(MODELS.tts, (m) => post(m, 'generateContent', body));
  const data = await res.json();
  const inline = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
  if (!inline) throw new HttpError(502, 'No audio returned');
  const raw = Uint8Array.from(Buffer.from(inline.data, 'base64'));
  if (/wav/i.test(inline.mimeType)) return { bytes: raw, mime: 'audio/wav' };
  const rate = Number(/rate=(\d+)/i.exec(inline.mimeType)?.[1] || 24000);
  return { bytes: pcmToWav(raw, rate), mime: 'audio/wav' };
}

/** Image (Nano Banana). Needs billing on the Google project; free tier has 0 image quota. */
export async function image({ prompt, aspect = '3:4' }) {
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: aspect } },
  };
  const { res } = await withFallback(MODELS.image, (m) => post(m, 'generateContent', body));
  const data = await res.json();
  const inline = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
  if (!inline) throw new HttpError(502, 'No image returned');
  return { b64: inline.data, mime: inline.mimeType };
}

function pcmToWav(pcm, rate, channels = 1, bits = 16) {
  const h = new DataView(new ArrayBuffer(44));
  const w = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); h.setUint32(4, 36 + pcm.length, true); w(8, 'WAVE'); w(12, 'fmt ');
  h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, channels, true);
  h.setUint32(24, rate, true); h.setUint32(28, (rate * channels * bits) / 8, true);
  h.setUint16(32, (channels * bits) / 8, true); h.setUint16(34, bits, true);
  w(36, 'data'); h.setUint32(40, pcm.length, true);
  const out = new Uint8Array(44 + pcm.length);
  out.set(new Uint8Array(h.buffer), 0); out.set(pcm, 44);
  return out;
}
