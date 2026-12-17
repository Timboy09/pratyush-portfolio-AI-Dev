// Painted loops (Veo 3.1, first frame = last frame, so they wrap without a cut).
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
const HD = new Set(['bhai', 'pandit', 'kaala', 'coach']);
const slowLink = () => saveData() || /2g|3g/.test(navigator.connection?.effectiveType || '');
const coverPx = () => Math.max(innerWidth, (innerHeight * 16) / 9) * Math.min(devicePixelRatio || 1, 3);
export const hdLoop = (name) => HD.has(name) && coverPx() > 1600 && !slowLink();
// small screens get the 720px cut, except full-screen players (data-loop-full), which a phone stretches ~6x to fill its height
export const loopSrc = (name, full = false) =>
  `/loops/${name}${full && hdLoop(name) ? '-hd' : small.matches && !full ? '-sm' : ''}.${ext}`;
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
    v.addEventListener('playing', () => v.classList.add('is-live'));
  }
}

/** Start a loop if it is allowed (and, unless forced, on screen). */
export function playLoop(v, force = false) {
  if (!loopsAllowed() || (!force && !onScreen.has(v))) return;
  if (v.dataset.loopActive === '0') return;
  const want = new URL(loopSrc(v.dataset.loop, v.dataset.loopFull === '1'), location.href).href;
  if (v.src !== want) v.src = want;
  v.play().catch(() => {});
}

export function stopLoop(v) { if (!v.paused) v.pause(); }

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
