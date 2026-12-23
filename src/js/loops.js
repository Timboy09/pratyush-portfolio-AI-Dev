// Painted loops (Veo 3.1). Veo's clips do not end where they start, so each was given a 1 s moving crossfade
// back into its opening (scripts/seamless-loop.py) and wraps without a jump.
// Each <video data-loop="name"> sits over a still of the very same first frame and fades in once playing.
// Videos load lazily, play only while on screen, and never play for reduced motion, data saver or paused motion.

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const small = matchMedia('(max-width: 760px)');
const saveData = () => navigator.connection?.saveData === true;
const paused = () => document.documentElement.classList.contains('motion-paused');
export const loopsAllowed = () => !reduce.matches && !saveData() && !paused();

// H.264 where it decodes (Safari, Chrome, Edge, Firefox); VP9 WebM for Chromium builds without H.264
const probe = document.createElement('video');
const ext = probe.canPlayType('video/mp4; codecs="avc1.640028"') ? 'mp4' : 'webm';
// 2560×1440 cuts (Real-ESRGAN video x2 mixed 50/50 with the source, docs/LOOP-UPSCALE.md) for full-screen players.
// Only where the 1280 cut would be stretched past ~1.25x in device pixels, and never on data saver or a 2G/3G link.
const HD = new Set(['bhai', 'pandit', 'kaala', 'coach', 'hero']);
const slowLink = () => saveData() || /2g|3g/.test(navigator.connection?.effectiveType || '');
const coverPx = () => Math.max(innerWidth, (innerHeight * 16) / 9) * Math.min(devicePixelRatio || 1, 3);
// canPlayType above vouches only for a 1080p-class stream: ask whether this device decodes the 1440p cut smoothly.
let hdDecodes = false;
navigator.mediaCapabilities?.decodingInfo({ type: 'file', video: {
  contentType: ext === 'mp4' ? 'video/mp4; codecs="avc1.640033"' : 'video/webm; codecs="vp09.00.51.08"',
  width: 2560, height: 1440, bitrate: 6_000_000, framerate: 24,
} }).then((r) => { hdDecodes = r.supported && r.smooth; }).catch(() => {});
// Once an HD cut fails or stalls, use the 1280 cut for the rest of the visit (Safari and Firefox report no link speed).
let hdOff = false;
try { hdOff = sessionStorage.getItem('cm-hd-off') === '1'; } catch {}
const HD_PATIENCE = 6000;
export const hdLoop = (name) => HD.has(name) && hdDecodes && !hdOff && coverPx() > 1600 && !slowLink();

function fallBack(v) {
  if (!/-hd\.(mp4|webm)$/.test(v.src)) return;
  hdOff = true;
  try { sessionStorage.setItem('cm-hd-off', '1'); } catch {}
  v.src = v.src.replace(/-hd\.(mp4|webm)$/, '.$1');
  v.play().catch(() => {});
}
// small screens get the 720px cut, except full-screen players (data-loop-full), which a phone stretches ~6x to fill its height
// data-loop-sharp keeps a full-bleed loop (the hero) off the 720px cut on phones, where it covers ~2400 device px
export const loopSrc = (name, full = false, sharp = false) =>
  `/loops/${name}${full && hdLoop(name) ? '-hd' : small.matches && !full && !sharp ? '-sm' : ''}.${ext}`;
/** The still under a loop: its own first frame, from the same cut the player will stream. */
export const loopStill = (name, full = false) => `/loops/${name}${full && hdLoop(name) ? '-hd' : ''}.webp`;

const onScreen = new Set();
let io;

/** Prepare a muted, inline, looping video element for a painted loop. */
export function primeLoop(v, name) {
  v.muted = true; v.loop = true; v.playsInline = true;
  v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
  v.preload = 'none';
  v.disablePictureInPicture = true;
  v.setAttribute('aria-hidden', 'true');
  v.dataset.loop = name;
  if (!v.dataset.primed) {
    v.dataset.primed = '1';
    v.addEventListener('playing', () => { v.classList.add('is-live'); clearTimeout(v.hdTimer); });
    v.addEventListener('error', () => fallBack(v));
  }
}

/** Start a loop if it is allowed (and, unless forced, on screen). */
export function playLoop(v, force = false) {
  if (!loopsAllowed() || (!force && !onScreen.has(v))) return;
  if (v.dataset.loopActive === '0') return;
  const want = new URL(loopSrc(v.dataset.loop, v.dataset.loopFull === '1', v.dataset.loopSharp === '1'), location.href).href;
  if (v.src !== want) v.src = want;
  v.play().catch(() => {});
  // an HD cut that has not started within HD_PATIENCE hands over to the 1280 cut (the still covers the wait)
  clearTimeout(v.hdTimer);
  if (want.includes('-hd.')) v.hdTimer = setTimeout(() => { if (!v.paused && v.src === want && v.readyState < 3) fallBack(v); }, HD_PATIENCE);
}

export function stopLoop(v) { clearTimeout(v.hdTimer); if (!v.paused) v.pause(); }

export function initLoops(root = document) {
  if (!io) {
    io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { onScreen.add(e.target); playLoop(e.target); }
        else { onScreen.delete(e.target); stopLoop(e.target); }
      }
    }, { rootMargin: '200px 0px' });
    // pause / resume with the site's motion toggle
    new MutationObserver(() => document.querySelectorAll('video[data-loop]').forEach((v) => (paused() ? stopLoop(v) : playLoop(v))))
      .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }
  root.querySelectorAll('video[data-loop]').forEach((v) => {
    if (v.dataset.observed) return;
    v.dataset.observed = '1';
    primeLoop(v, v.dataset.loop);
    io.observe(v);
  });
}
