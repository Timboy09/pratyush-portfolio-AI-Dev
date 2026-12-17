// The Director: one clock that moves the camera, the light and the optical soundtrack in
// Cinema Mode. Everything is driven by the character's actual voice (Web Audio analyser);
// when there is no audio, word onsets stand in for it. Nothing runs under reduced motion.

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const lerp = (a, b, k) => a + (b - a) * k;
const OVER = 1.2, PAD = (OVER - 1) / 2; // camera layer size vs the frame; must match .cinema-cam in show.css

// A small shot list. Each subtitle line cuts to the next; lines ending in "!" punch in.
const SHOTS = [
  { x: 0, y: 0, s: 1.05 },     // establishing
  { x: -2.2, y: -0.6, s: 1.1 }, // drift left, closer
  { x: 2, y: 0.4, s: 1.08 },    // drift right
  { x: 0, y: -1.2, s: 1.14 },   // slow push to the face
];

let vctx = null;

/** Call inside the click that opens Cinema Mode, so the browser lets the voice context run. */
export function warmEar() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || reduce()) return;
    vctx ||= new AC();
    vctx.resume();
  } catch { /* analysis is optional */ }
}

/** Tap an <audio> element for loudness and waveform. A separate context, so the voice plays even when the score is muted. */
function tap(audio) {
  try {
    // only re-route the voice through Web Audio when the context is already running,
    // otherwise the voice would be silenced; word onsets stand in instead
    if (!vctx || vctx.state !== 'running') return null;
    const src = vctx.createMediaElementSource(audio);
    const an = vctx.createAnalyser();
    an.fftSize = 1024; an.smoothingTimeConstant = 0.5;
    src.connect(an); an.connect(vctx.destination);
    return { an, buf: new Uint8Array(an.fftSize) };
  } catch { return null; }
}

export function createDirector(dialog) {
  const cam = dialog.querySelector('.cinema-cam');
  const optical = dialog.querySelector('.cinema-optical');
  const og = optical.getContext('2d');
  const still = reduce();
  let raf = 0, t0 = 0, shot = SHOTS[0], cur = { x: 0, y: 0, s: 1.04 }, punch = 0, amp = 0, fake = 0;
  let px = 0, py = 0, mx = 0, my = 0, ear = null, shotIx = 0, trail = [];
  let ox = 0.5, oy = 0.45; // the character's position: the zoom's anchor

  const onMove = (e) => {
    mx = (e.clientX / innerWidth - 0.5) * 2;
    my = (e.clientY / innerHeight - 0.5) * 2;
  };

  function loudness() {
    if (ear) {
      ear.an.getByteTimeDomainData(ear.buf);
      let sum = 0;
      for (let i = 0; i < ear.buf.length; i += 4) { const v = (ear.buf[i] - 128) / 128; sum += v * v; }
      return Math.min(1, Math.sqrt(sum / (ear.buf.length / 4)) * 4.2);
    }
    fake *= 0.9; // word-onset envelope when there is no voice to listen to
    return fake;
  }

  function drawOptical(a) {
    const w = optical.width, h = optical.height;
    trail.unshift(a); if (trail.length > h / 3) trail.pop();
    og.clearRect(0, 0, w, h);
    og.fillStyle = 'rgba(255,240,210,.85)';
    // variable-area track: a mirrored bar per row, scrolling down like film through the gate
    trail.forEach((v, i) => {
      const half = Math.max(1, v * (w / 2 - 3));
      og.fillRect(w / 2 - half, i * 3, half * 2, 2);
    });
  }

  function frame(now) {
    const t = (now - t0) / 1000;
    const a = loudness();
    amp = lerp(amp, a, a > amp ? 0.5 : 0.12);
    dialog.style.setProperty('--amp', amp.toFixed(3));
    if (!still && !document.documentElement.classList.contains('motion-paused')) {
      punch *= 0.93;
      px = lerp(px, mx, 0.04); py = lerp(py, my, 0.04);
      cur.x = lerp(cur.x, shot.x, 0.018); cur.y = lerp(cur.y, shot.y, 0.018); cur.s = lerp(cur.s, shot.s, 0.012);
      // handheld: a few incommensurate sines; gate weave: tiny 24 fps steps
      const hx = Math.sin(t * 0.7) * 0.25 + Math.sin(t * 1.9 + 1) * 0.12;
      const hy = Math.cos(t * 0.53) * 0.2 + Math.sin(t * 2.3) * 0.1;
      const weave = Math.floor(t * 24) % 3 === 0 ? (Math.random() - 0.5) * 0.12 : 0;
      const s = Math.min(OVER, cur.s + t * 0.0016 + punch + amp * 0.012);
      // keep the painting covering the frame: with the zoom anchored on the character (ox, oy),
      // a shift is safe only within [-(1-o)(s-1), o(s-1)]; stay 10% inside that
      const r = (s - 1) * 100 * 0.9;
      const room = (o, v) => Math.max(-(1 - o) * r, Math.min(o * r, v));
      const x = room(ox, cur.x + hx - px * 0.35), y = room(oy, cur.y + hy + weave - py * 0.25);
      // The camera layer is OVER x the frame with its origin at its top-left (see show.css). The shot we
      // want is "scale s about the anchor (ox, oy), then move (x, y)% of the frame"; on the big layer that
      // is translate(T) scale(s / OVER), with T in % of the layer's own size. s <= OVER, so it only shrinks.
      const tx = (ox * (1 - s) + x / 100 + PAD) / OVER * 100, ty = (oy * (1 - s) + y / 100 + PAD) / OVER * 100;
      cam.style.transform = `translate3d(${tx.toFixed(3)}%, ${ty.toFixed(3)}%, 0) scale(${(s / OVER).toFixed(5)})`;
    }
    drawOptical(amp);
    raf = requestAnimationFrame(frame);
  }

  return {
    start() {
      cancelAnimationFrame(raf);
      const cs = dialog.style;
      ox = (parseFloat(cs.getPropertyValue('--fx')) || 50) / 100; oy = (parseFloat(cs.getPropertyValue('--fy')) || 45) / 100;
      t0 = performance.now(); shotIx = 0; shot = SHOTS[0]; cur = { x: 0, y: 0, s: 1.04 }; punch = 0; amp = 0; trail = [];
      ear = null;
      cam.style.transform = '';
      addEventListener('pointermove', onMove, { passive: true });
      raf = requestAnimationFrame(frame);
    },
    listen(audio) { ear = tap(audio); },
    /** A new subtitle line: cut to the next shot, punch in on an exclamation. */
    cut(lineText) {
      shotIx = (shotIx + 1) % SHOTS.length;
      shot = SHOTS[shotIx];
      if (/!["'”)]*$/.test(lineText.trim())) punch = 0.05;
    },
    /** Optional, for scripted scenes: frame a specific shot and re-anchor the zoom on a new focal point. */
    frame(next, fx, fy, kick = 0) {
      if (fx != null) { ox = fx; oy = fy; }
      shot = next; punch = Math.max(punch, kick);
    },
    /** A word was spoken (drives the light when there is no audio to analyse). */
    beat(strong) { fake = Math.max(fake, strong ? 0.9 : 0.55); },
    stop() {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', onMove);
      ear = null;
      dialog.style.setProperty('--amp', '0');
    },
  };
}

/** A tile of film grain, generated once (no image download). */
export function grainTile() {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const g = c.getContext('2d');
  const img = g.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 26;
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}
