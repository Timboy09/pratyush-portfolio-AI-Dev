// Living paintings: every painting is paired with a depth map (Depth Anything V2, computed offline),
// and one shared WebGL renderer turns the pair into 2.5D parallax that follows the pointer and the scroll.
// Markup: <img data-depth="/depth/x.webp" data-focus=".5" data-strength=".03"> inside a positioned box.
// The <img> stays in the DOM (alt text, fallback); a canvas is layered over it once the first frame is drawn.

const VS = `attribute vec2 p; varying vec2 v;
void main(){ v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

// Inverse parallax mapping: find the source texel q whose displaced position lands on this pixel,
// q = uv + off * (depth(q) - focus), by fixed-point iteration (fewer stretched edges than one lookup).
const FS = `precision mediump float;
varying vec2 v;
uniform sampler2D img, dep;
uniform vec2 off, scale, shift;
uniform float focus, zoom;
void main(){
  vec2 uv = ((v - .5) / zoom + .5) * scale + shift;
  vec2 q = uv;
  // depth is read through a small cross blur, so the face/background edge bends instead of tearing
  vec2 e = vec2(.006, .0);
  for (int i = 0; i < 4; i++) {
    float d = (texture2D(dep, q).r * 2. + texture2D(dep, q + e).r + texture2D(dep, q - e).r
             + texture2D(dep, q + e.yx).r + texture2D(dep, q - e.yx).r) / 6.;
    q = uv + off * (d - focus);
  }
  gl_FragColor = vec4(texture2D(img, clamp(q, .002, .998)).rgb, 1.);
}`;

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const paused = () => document.documentElement.classList.contains('motion-paused');
// up to 2x: at the old 1.5 cap, portraits on Retina screens and phones rendered soft (measured 18% less edge detail)
const DPR = Math.min(devicePixelRatio || 1, 2);
const pointer = { x: 0, y: 0 };
const items = new Map(); // img -> state
const visible = new Set();
let gl, glc, u = {}, raf = 0, io;

function shader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function setup() {
  glc = document.createElement('canvas');
  gl = glc.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) return false;
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // one big triangle
  const a = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  for (const k of ['img', 'dep', 'off', 'scale', 'shift', 'focus', 'zoom']) u[k] = gl.getUniformLocation(prog, k);
  gl.uniform1i(u.img, 0); gl.uniform1i(u.dep, 1);
  return true;
}

function texture(source) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
  return t;
}

const loaded = (img) => (img.complete && img.naturalWidth ? img.decode().catch(() => {}) : new Promise((r) => img.addEventListener('load', r, { once: true })));

async function wake(it) {
  if (it.ready || it.loading) return;
  it.loading = true;
  const d = new Image();
  d.src = it.img.dataset.depth;
  await Promise.all([loaded(it.img), d.decode().catch(() => {})]);
  if (!d.naturalWidth || !it.img.naturalWidth) return;
  it.tex = texture(it.img);
  it.dep = texture(d);
  it.iw = it.img.naturalWidth; it.ih = it.img.naturalHeight;
  it.ready = true;
  size(it);
  draw(it);
  it.canvas.classList.add('is-live');
  kick();
}

function size(it) {
  const r = it.img.getBoundingClientRect();
  it.canvas.width = Math.max(2, Math.round(r.width * DPR));
  it.canvas.height = Math.max(2, Math.round(r.height * DPR));
  const [px, py] = (getComputedStyle(it.img).objectPosition || '50% 50%').split(' ').map((s) => (parseFloat(s) || 50) / 100);
  const ca = r.width / Math.max(1, r.height), ia = it.iw / it.ih;
  if (ca > ia) { const h = ia / ca; it.scale = [1, h]; it.shift = [0, (1 - h) * py]; }
  else { const w = ca / ia; it.scale = [w, 1]; it.shift = [(1 - w) * px, 0]; }
}

function draw(it) {
  const { width: w, height: h } = it.canvas;
  if (glc.width < w) glc.width = w;
  if (glc.height < h) glc.height = h;
  gl.viewport(0, 0, w, h);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, it.tex);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, it.dep);
  // strength = displacement as a fraction of the box width; y is capped so wide strips don't swim
  const s = it.strength;
  gl.uniform2f(u.off, it.x * s * it.scale[0], it.y * s * it.scale[1] * Math.min(w / h, 1.2));
  gl.uniform2f(u.scale, it.scale[0], it.scale[1]);
  gl.uniform2f(u.shift, it.shift[0], it.shift[1]);
  gl.uniform1f(u.focus, it.focus);
  gl.uniform1f(u.zoom, 1 + s * 2.4); // overscan so displaced edges never show
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  it.ctx.drawImage(glc, 0, glc.height - h, w, h, 0, 0, w, h);
}

function frame(t) {
  raf = 0;
  if (paused()) return;
  for (const it of visible) {
    if (!it.ready) continue;
    const r = it.img.getBoundingClientRect();
    const scroll = Math.max(-1, Math.min(1, ((r.top + r.height / 2) / innerHeight - 0.5) * 2));
    let tx, ty;
    if (it.hover) { tx = it.hx; ty = it.hy; }
    else {
      tx = pointer.x * 0.4 + Math.sin(t / 2900 + it.seed) * 0.3;
      ty = pointer.y * 0.3 + Math.cos(t / 3700 + it.seed) * 0.2 + scroll * 0.4;
    }
    // never past ±1: beyond that the painting tears at depth edges
    tx = Math.max(-1, Math.min(1, tx)); ty = Math.max(-1, Math.min(1, ty));
    it.x += (tx - it.x) * 0.05;
    it.y += (ty - it.y) * 0.05;
    draw(it);
  }
  if (visible.size) raf = requestAnimationFrame(frame);
}

function kick() { if (!raf && visible.size && !paused()) raf = requestAnimationFrame(frame); }

/** Make every img[data-depth] under root a living painting. Safe to call again for new content. */
export function initLiving(root = document) {
  if (reduce.matches) return;
  if (!gl && !setup()) return;
  if (!io) {
    io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const it = items.get(e.target);
        if (!it) continue;
        if (e.isIntersecting) { visible.add(it); wake(it); } else visible.delete(it);
      }
      kick();
    }, { rootMargin: '120px 0px' });
    addEventListener('pointermove', (e) => {
      pointer.x = (e.clientX / innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / innerHeight - 0.5) * 2;
    }, { passive: true });
    new MutationObserver(kick).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const ro = new ResizeObserver((entries) => { for (const e of entries) { const it = items.get(e.target); if (it?.ready) { size(it); draw(it); } } });
    initLiving.ro = ro;
  }
  root.querySelectorAll('img[data-depth]').forEach((img, i) => {
    if (items.has(img)) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'living';
    canvas.setAttribute('aria-hidden', 'true');
    img.after(canvas);
    const it = {
      img, canvas, ctx: canvas.getContext('2d', { alpha: false }),
      focus: parseFloat(img.dataset.focus ?? '0.5'), strength: parseFloat(img.dataset.strength ?? '0.03'),
      x: 0, y: 0, seed: i * 1.7 + Math.random(), hover: false, hx: 0, hy: 0,
    };
    // a hovered painting follows the pointer inside it, more strongly
    const host = img.closest('[data-depth-host]') || img.parentElement;
    host.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      it.hover = true;
      it.hx = ((e.clientX - r.left) / r.width - 0.5) * 1.4;
      it.hy = ((e.clientY - r.top) / r.height - 0.5) * 1.1;
    });
    host.addEventListener('pointerleave', () => { it.hover = false; });
    items.set(img, it);
    io.observe(img);
    initLiving.ro.observe(img);
  });
}
