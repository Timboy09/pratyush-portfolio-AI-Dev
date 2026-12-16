// Sound design: the original score (Lyria 3.5) plus synthesised SFX (Web Audio, zero bytes).
// Nothing plays until the visitor chooses "Enter with sound" or turns sound on.
const KEY = 'cm-sound';
let ctx = null, master, sfxBus, musicBus, musicEl, noiseBuf;
let on = false, ducks = 0;
const MUSIC = 0.34, MUSIC_DUCKED = 0.07;

function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.6; sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
  musicEl = new Audio('/audio/score.mp3');
  musicEl.loop = true; musicEl.preload = 'auto';
  ctx.createMediaElementSource(musicEl).connect(musicBus);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return true;
}

const musicLevel = () => (ducks ? MUSIC_DUCKED : MUSIC);
function setMusic(level, t = 0.5) { if (ctx) musicBus.gain.setTargetAtTime(level, ctx.currentTime, t / 3); }

export const soundOn = () => on;

export async function setSound(value) {
  if (value && !ensure()) return;
  on = value;
  try { sessionStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ }
  document.querySelectorAll('[data-sound-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('i').textContent = on ? '🔊' : '🔇';
    b.querySelector('span').textContent = on ? 'Sound on' : 'Sound off';
  });
  if (!ctx) return;
  if (on) {
    await ctx.resume();
    try { await musicEl.play(); } catch { /* blocked until a gesture */ }
    setMusic(musicLevel(), 2.5);
  } else {
    setMusic(0, 0.4);
    setTimeout(() => { if (!on) { musicEl.pause(); ctx.suspend(); } }, 500);
  }
}

/** Lower the music while a character speaks; call again with false to restore. */
export function duck(down) {
  ducks = Math.max(0, ducks + (down ? 1 : -1));
  if (on) setMusic(musicLevel(), 0.6);
}

/* ---------- synth helpers ---------- */
function env(g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function noise({ t = ctx.currentTime, dur = 0.2, type = 'bandpass', f = 1000, f2, q = 1, peak = 0.5, a = 0.004, out = sfxBus }) {
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const flt = ctx.createBiquadFilter(); flt.type = type; flt.Q.value = q;
  flt.frequency.setValueAtTime(f, t);
  if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain(); env(g, t, a, peak, dur);
  src.connect(flt).connect(g).connect(out);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
}
function tone({ t = ctx.currentTime, dur = 0.2, f = 440, f2, type = 'sine', peak = 0.3, a = 0.004 }) {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain(); env(g, t, a, peak, dur);
  o.connect(g).connect(sfxBus); o.start(t); o.stop(t + dur + 0.05);
}
const ready = () => on && ctx && ctx.state === 'running';

/* ---------- the effects ---------- */
export const sfx = {
  /** Film-leader "two-pop" beep. */
  beep() { if (!ready()) return; tone({ f: 1000, dur: 0.11, peak: 0.22, a: 0.002 }); },
  /** Projector clatter: filtered noise gated at 24 frames per second. Returns a stop function. */
  projector(level = 0.18) {
    if (!ready()) return () => {};
    const t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.9;
    const gate = ctx.createGain(); gate.gain.value = 0.35;
    const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 24;
    const depth = ctx.createGain(); depth.gain.value = 0.32; lfo.connect(depth).connect(gate.gain);
    const hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 55;
    const humLp = ctx.createBiquadFilter(); humLp.type = 'lowpass'; humLp.frequency.value = 180;
    const humG = ctx.createGain(); humG.gain.value = 0.25;
    const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(level, t + 0.4);
    src.connect(bp).connect(gate).connect(out);
    hum.connect(humLp).connect(humG).connect(out);
    out.connect(sfxBus);
    src.start(t); lfo.start(t); hum.start(t);
    return () => {
      const n = ctx.currentTime;
      out.gain.cancelScheduledValues(n); out.gain.setTargetAtTime(0.0001, n, 0.15);
      [src, lfo, hum].forEach((x) => x.stop(n + 0.8));
    };
  },
  /** Clapperboard snap. */
  clap() {
    if (!ready()) return;
    const t = ctx.currentTime;
    noise({ t, dur: 0.09, type: 'highpass', f: 1800, peak: 0.7, a: 0.001 });
    tone({ t, dur: 0.07, f: 210, f2: 120, type: 'triangle', peak: 0.5, a: 0.001 });
  },
  /** Ticket stub tearing. */
  tear() {
    if (!ready()) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 7; i++) noise({ t: t + i * 0.028 + Math.random() * 0.01, dur: 0.035, f: 1600 + i * 380, q: 3, peak: 0.16 + Math.random() * 0.1, a: 0.002 });
  },
  /** Rubber stamp thud. */
  stamp() {
    if (!ready()) return;
    const t = ctx.currentTime;
    tone({ t, dur: 0.28, f: 120, f2: 42, peak: 0.75, a: 0.002 });
    noise({ t, dur: 0.08, type: 'lowpass', f: 900, peak: 0.45, a: 0.001 });
  },
  /** Soft pen mark (a new memory). */
  pen() { if (!ready()) return; noise({ dur: 0.16, f: 3800, f2: 2600, q: 4, peak: 0.08, a: 0.02 }); },
  /** Curtain / letterbox whoosh. */
  whoosh() { if (!ready()) return; noise({ dur: 0.9, f: 260, f2: 1900, q: 0.8, peak: 0.22, a: 0.35 }); },
  /** Paintbrush swish (a forged poster appears). */
  brush() { if (!ready()) return; noise({ dur: 0.5, f: 1200, f2: 4200, q: 1.4, peak: 0.16, a: 0.12 }); },
  /** Tiny UI tick (sending a message). */
  tick() { if (!ready()) return; tone({ f: 1800, dur: 0.03, type: 'triangle', peak: 0.12, a: 0.001 }); },
};

export function initSound() {
  let pref = null;
  try { pref = sessionStorage.getItem(KEY); } catch { /* private mode */ }
  document.querySelectorAll('[data-sound-toggle]').forEach((b) => b.addEventListener('click', () => setSound(!on)));
  // Returning visitor who chose sound: resume on their first interaction (autoplay rules).
  if (pref === 'on') {
    const resume = () => { setSound(true); removeEventListener('pointerdown', resume); removeEventListener('keydown', resume); };
    addEventListener('pointerdown', resume, { once: true });
    addEventListener('keydown', resume, { once: true });
  }
}
