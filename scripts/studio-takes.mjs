// Studio takes: record every fixed line once (openings, Screen Test scenes) and serve it as a static
// file, so it costs no API quota and sounds the same for every visitor. See docs/VOICE-FREE.md.
//
//   GEMINI_API_KEY=... node scripts/studio-takes.mjs            # record what is missing
//   GEMINI_API_KEY=... node scripts/studio-takes.mjs --prune    # also delete takes no line uses any more
//
// Cards with engine 'live' are recorded on the Live API and checked against their transcript.
// Locked cards (Bhai, Kaala, Coach) are recorded only on their approved primary TTS model, so the
// take is the approved sound; if that model is out of quota they are skipped and keep using the API.
// Needs ffmpeg for MP3 encoding. A take is keyed by voice + direction + text, so editing a line or a
// voice makes a new take and the site falls back to live voice until this script is run again.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCKED_PRIMARY = 'gemini-3.1-flash-tts-preview';
process.env.TTS_MODELS = LOCKED_PRIMARY; // the approved sound only; never a fallback model
if (!process.env.GEMINI_API_KEY) { console.error('Set GEMINI_API_KEY'); process.exit(1); }

const { FACES } = await import(path.join(ROOT, 'src/js/nf-data.js'));
const { CHARACTERS } = await import(path.join(ROOT, 'src/js/characters.js'));
const { resolvePersona } = await import(path.join(ROOT, 'api/_lib/personas.js'));
const { speak } = await import(path.join(ROOT, 'api/_lib/gemini.js'));
const { liveTake, LIVE_MODELS } = await import(path.join(ROOT, 'api/_lib/live.js'));

const OUT = path.join(ROOT, 'public/voice');
const MANIFEST = path.join(ROOT, 'src/js/studio.json');
const TMP = fs.mkdtempSync(path.join((await import('node:os')).tmpdir(), 'takes-'));
fs.mkdirSync(OUT, { recursive: true });

// The exact text each page sends to /api/voice, and the persona it sends it for.
const lines = [];
for (const f of FACES) {
  lines.push({ id: f.id, raw: f.opening });
  lines.push({ id: f.id, raw: f.scene.shots.map((s) => s.text).join(' '), shots: f.scene.shots.map((s) => s.text) });
}
for (const c of CHARACTERS) lines.push({ id: c.id, raw: c.opening });

const clean = (t) => t.replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim(); // same cleanup as /api/voice
const words = (t) => t.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean);
const secsOf = (wav) => (wav.length - 44) / 48_000;
const plausible = (secs, n) => secs > n * 0.25 && secs < n * 1.3 + 3;
const mp3 = (wavs, out) => {
  const files = wavs.map((w, i) => { const f = path.join(TMP, `p${i}.wav`); fs.writeFileSync(f, w); return f; });
  const gap = path.join(TMP, 'gap.wav');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-t', '0.45', '-i', 'anullsrc=r=24000:cl=mono', gap]);
  const list = path.join(TMP, 'list.txt');
  fs.writeFileSync(list, files.flatMap((f, i) => (i ? [`file '${gap}'`, `file '${f}'`] : [`file '${f}'`])).join('\n'));
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-ac', '1', '-b:a', '96k', out]);
};

async function live(card, text) {
  const n = words(text).length;
  for (let a = 0; a < 4; a++) {
    const model = LIVE_MODELS[Math.min(a >> 1, LIVE_MODELS.length - 1)];
    try {
      const t = await liveTake({ model, text, voice: card.voice, style: card.voiceStyle });
      const heard = t.said ? words(t.said).length : n;
      const ok = plausible(t.secs, n) && heard / n > 0.9 && heard / n < 1.12;
      console.log(`   ${model} try ${a + 1}: ${t.secs.toFixed(1)}s, heard ${heard}/${n} words ${ok ? 'OK' : '(retake)'}`);
      if (ok) return t.wav;
    } catch (e) { console.log(`   ${model} try ${a + 1}: ${e.message}`); }
  }
  return null;
}

async function tts(card, text) {
  try {
    const { bytes } = await speak({ text, voice: card.voice, style: card.voiceStyle });
    const wav = Buffer.from(bytes);
    if (plausible(secsOf(wav), words(text).length)) return wav;
    console.log(`   ${LOCKED_PRIMARY}: implausible length ${secsOf(wav).toFixed(1)}s`);
  } catch (e) { console.log(`   ${LOCKED_PRIMARY}: ${e.message}`); }
  return null;
}

const manifest = {};
let made = 0, kept = 0, skipped = 0;
for (const line of lines) {
  const card = resolvePersona({ persona: line.id });
  const engine = card.engine === 'live' ? 'live' : 'tts';
  const text = clean(line.raw);
  const hash = crypto.createHash('sha1').update(`${engine}|${card.voice}|${card.voiceStyle}|${text}`).digest('hex').slice(0, 10);
  const file = `${line.id}-${hash}.mp3`;
  if (fs.existsSync(path.join(OUT, file))) { manifest[`${line.id}::${line.raw}`] = `/voice/${file}`; kept++; continue; }
  console.log(`${line.id} (${engine}): ${text.slice(0, 60)}…`);
  let parts = null;
  if (engine === 'live') {
    const whole = await live(card, text);
    if (whole) parts = [whole];
    else if (line.shots) { // long scenes sometimes stop early: record shot by shot and join
      parts = [];
      for (const s of line.shots) { const w = await live(card, clean(s)); if (!w) { parts = null; break; } parts.push(w); }
    }
  } else {
    const w = await tts(card, text);
    if (w) parts = [w];
  }
  if (!parts) { console.log('   skipped: no clean take; the site keeps using the API for this line'); skipped++; continue; }
  mp3(parts, path.join(OUT, file));
  manifest[`${line.id}::${line.raw}`] = `/voice/${file}`;
  made++;
}

fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1) + '\n');
if (process.argv.includes('--prune')) {
  const used = new Set(Object.values(manifest).map((u) => path.basename(u)));
  for (const f of fs.readdirSync(OUT)) if (!used.has(f)) { fs.rmSync(path.join(OUT, f)); console.log('pruned', f); }
}
fs.rmSync(TMP, { recursive: true, force: true });
console.log(`\n${made} recorded, ${kept} kept, ${skipped} skipped -> ${Object.keys(manifest).length} studio takes`);
