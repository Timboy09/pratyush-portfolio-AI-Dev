import { Engine } from './engine.js';
import { loadFonts } from './kit.js';
import { CUT, MAKE, effort, setEnv } from './shots.js';
import { SCUT, SMAKE, seffort, setStoryEnv } from './story.js';

// ?film=story is the vertical cut; anything else is the main film. h is the short side in pixels.
const q = new URLSearchParams(location.search), story = q.get('film') === 'story', h = +(q.get('h') || 1080), long = Math.round(h * 16 / 9);
const [W, H, cut, make, work] = story ? [h, long, SCUT, SMAKE, seffort] : [long, h, CUT, MAKE, effort];
const canvas = document.querySelector('canvas'); canvas.width = W; canvas.height = H;
const eng = new Engine(canvas, W, H), shots = {};
const ready = (async () => { await loadFonts('/public/'); const e = await (await fetch('/assets/bhai-env.json')).json(); setEnv(e); setStoryEnv(e); })();

window.renderFrame = async (f, samples) => {
  await ready;
  const i = cut.findIndex((c, k) => f >= c && f < cut[k + 1]);
  if (!shots[i]) { for (const k in shots) delete shots[k]; shots[i] = await make[i]('/assets/'); }
  const s = shots[i]; s.now = f; await s.prepare?.(f);
  eng.render(s, f, samples * work(f));
  const err = eng.r.getContext().getError(); return err ? `gl error ${err}` : 'ok';
};
