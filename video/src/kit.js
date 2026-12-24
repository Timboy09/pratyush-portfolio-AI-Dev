// Building blocks: paintings that catch light, cut-out people, rain, dust, smoke, beams, solid lettering.
// Everything is a pure function of time, so any frame can be rendered on its own.
import * as THREE from 'three';
import opentype from 'opentype.js';

export const C = (h) => new THREE.Color(h);
export const RED = '#e8261b', GOLD = '#ffb21a', PINK = '#ff2e88', TEAL = '#1fe0cf', PAPER = '#f6ead0', INK = '#07050a';

/* ---------- time ---------- */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lin = (t, a, b) => clamp((t - a) / (b - a));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (t, a, b) => { const x = lin(t, a, b); return x * x * (3 - 2 * x); };
export const outExpo = (t, a, b) => { const x = lin(t, a, b); return x >= 1 ? 1 : 1 - 2 ** (-10 * x); };
export const inExpo = (t, a, b) => { const x = lin(t, a, b); return x <= 0 ? 0 : 2 ** (10 * x - 10); };
export const inOut = (t, a, b) => { const x = lin(t, a, b); return x < .5 ? 16 * x ** 5 : 1 - ((-2 * x + 2) ** 5) / 2; };
export const back = (t, a, b, s = 1.9) => { const x = lin(t, a, b) - 1; return 1 + (s + 1) * x ** 3 + s * x * x; };
export const hit = (t, at, decay = 6) => (t < at ? 0 : Math.exp(-(t - at) / decay));
export const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const wob = (t, s = 0) => Math.sin(t * 1.7 + s * 5.1) * .5 + Math.sin(t * 2.9 + s * 2.3) * .3 + Math.sin(t * 5.3 + s) * .2;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function shake(cam, t, at, amp, decay = 5) {
  const k = hit(t, at, decay) * amp; if (k < 1e-4) return;
  cam.position.x += Math.sin(t * 2.9) * k; cam.position.y += Math.cos(t * 3.7) * k; cam.rotateZ(Math.sin(t * 3.3) * k * .06);
}

/* ---------- light shared by every material in a shot ---------- */
export function lights() {
  return { lp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 1)) }, lc: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, amb: { value: new THREE.Vector3(.1, .1, .1) }, fog: { value: new THREE.Vector4(.012, .008, .02, 0) }, time: { value: 0 } };
}
export function light(L, i, x, y, z, range, color, k) {
  L.lp.value[i].set(x, y, z, range); const c = C(color); L.lc.value[i].set(c.r * k, c.g * k, c.b * k);
}
const LIT = `uniform vec4 lp[4]; uniform vec3 lc[4]; uniform vec3 amb; uniform vec4 fog; uniform float time;
vec3 shade(vec3 base, vec3 n, vec3 p, float gloss, float wrap){
  vec3 vd = normalize(cameraPosition - p), d = amb, s = vec3(0.);
  for (int i = 0; i < 4; i++) { vec3 l = lp[i].xyz - p; float q = length(l); l /= q; float at = 1. / (1. + pow(q / lp[i].w, 2.) * 3.);
    d += lc[i] * at * max((dot(n, l) + wrap) / (1. + wrap), 0.); s += lc[i] * at * pow(max(dot(n, normalize(l + vd)), 0.), 34.); }
  return base * d + s * gloss * (.25 + base); }
vec3 mist(vec3 c, vec3 p){ return mix(c, fog.rgb, 1. - exp(-fog.w * distance(cameraPosition, p))); }`;

/* ---------- assets ---------- */
const cache = new Map();
export let ANTON;
export async function tex(url, srgb = true, mips = true) {
  const key = url + srgb; if (cache.has(key)) return cache.get(key);
  const img = new Image(); img.src = url; await img.decode();
  const t = new THREE.Texture(img); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.premultiplyAlpha = false;
  t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  t.ar = img.naturalWidth / img.naturalHeight; cache.set(key, t); return t;
}
export async function loadFonts(base) {
  ANTON = opentype.parse(await (await fetch(base + 'anton.ttf')).arrayBuffer());
  const f = (n, u, w = '400', r) => new FontFace(n, `url(${base}${u})`, { weight: w, ...(r ? { unicodeRange: r } : {}) }).load().then((x) => document.fonts.add(x));
  await Promise.all([f('Anton', 'anton-latin-400-normal.woff2'), f('Yatra', 'yatra-one-devanagari-400-normal.woff2'), f('Rozha', 'rozha-one-latin-400-normal.woff2'),
    f('SG', 'space-grotesk-latin-400-normal.woff2'), f('SG', 'space-grotesk-latin-500-normal.woff2', '500'), f('SG', 'space-grotesk-latin-700-normal.woff2', '700'), f('JB', 'jetbrains-mono-latin-400-normal.woff2')]);
}

/* ---------- paintings ---------- */
const PV = `uniform sampler2D dep; uniform float disp, breathe, time, bend; varying vec2 u; varying vec3 wp; varying mat3 nb;
void main(){ u = uv; vec3 p = position; p.z += (texture2D(dep, uv).r - .5) * disp - bend * p.x * p.x;
  p.x += sin(time * 1.25 + uv.y * 2.) * breathe * uv.y * uv.y; p.y += sin(time * 1.9) * breathe * .5 * uv.y;
  vec4 w = modelMatrix * vec4(p, 1.); wp = w.xyz; nb = mat3(normalize(modelMatrix[0].xyz), normalize(modelMatrix[1].xyz), normalize(modelMatrix[2].xyz)); gl_Position = projectionMatrix * viewMatrix * w; }`;
const PF = `uniform sampler2D map, nrm; uniform float blur, gloss, wrap, nk, glow, alpha, useA, edge; uniform vec3 tint; uniform vec4 win; varying vec2 u; varying vec3 wp; varying mat3 nb; ${LIT}
void main(){ vec4 c = texture2D(map, u, blur); float a = mix(1., c.a, useA) * alpha;
  if (win.z > 0.) { vec2 q = abs(u - win.xy) - win.zw; a *= 1. - smoothstep(-edge, 0., max(q.x, q.y)); }
  if (a < .02) discard;
  vec3 n = texture2D(nrm, u, blur).xyz * 2. - 1.; n.xy *= nk; n = normalize(nb * normalize(n));
  vec3 o = shade(c.rgb * tint, n, wp, gloss, wrap); float l = max(c.r, max(c.g, c.b)); o += c.rgb * tint * smoothstep(.45, .95, l) * glow;
  gl_FragColor = vec4(mist(o, wp), a); }`;
export async function painting(A, name, L, o = {}) {
  const { map = name + '.jpg', w = 4, disp = .6, seg = 200, cut = false } = o;
  const m = await tex(A + map), n = o.flat ? await flatN() : await tex(A + (o.nrm || name + '-n.jpg'), false), d = o.flat ? await flatN() : await tex(A + (o.dep || name + '-d.jpg'), false);
  const h = w / m.ar, mat = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, side: THREE.DoubleSide,
    uniforms: { ...L, map: { value: m }, nrm: { value: n }, dep: { value: d }, disp: { value: o.flat ? 0 : disp }, breathe: { value: o.breathe || 0 }, bend: { value: o.bend || 0 }, blur: { value: o.blur || 0 }, gloss: { value: o.gloss ?? .35 }, wrap: { value: o.wrap ?? .25 },
      nk: { value: o.nk ?? 1 }, glow: { value: o.glow ?? 0 }, alpha: { value: 1 }, useA: { value: cut ? 1 : 0 }, tint: { value: V(1, 1, 1) }, win: { value: new THREE.Vector4(.5, .5, 0, 0) }, edge: { value: .004 } } });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, o.flat ? 1 : seg, o.flat ? 1 : Math.round(seg / m.ar)), mat);
  mesh.w = w; mesh.h = h; mesh.u = mat.uniforms; mesh.frustumCulled = false; return mesh;
}
let _flat; const flatN = async () => { if (_flat) return _flat; const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, 4, 4); _flat = new THREE.CanvasTexture(c); return _flat; };
export const person = (A, n, L, o = {}) => painting(A, n, L, { map: n + '-fg.webp', cut: true, breathe: .02, disp: .55, wrap: .15, gloss: .5, ...o });

/* ---------- drawn labels (Hindi, notes, bubbles) ---------- */
export function label(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = false;
  const mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !o.add,
    uniforms: { ...(o.L || lights()), map: { value: t }, k: { value: o.k ?? 1 }, alpha: { value: 1 }, reveal: { value: 1 }, lit: { value: o.lit ?? 0 }, curl: { value: 0 } },
    vertexShader: `uniform float curl; varying vec2 u; varying vec3 wp, n; void main(){ u = uv; vec3 p = position; float a = curl * p.x; p.z += curl * p.x * p.x; vec4 w = modelMatrix * vec4(p, 1.); wp = w.xyz; n = normalize(mat3(modelMatrix) * normalize(vec3(-2. * a, 0., 1.))); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; uniform float k, alpha, reveal, lit; varying vec2 u; varying vec3 wp, n; ${LIT}
      void main(){ vec4 c = texture2D(map, u); c.a *= alpha * smoothstep(reveal * 1.05, reveal * 1.05 - .05, u.x); if (c.a < .01) discard; vec3 o = mix(c.rgb * k, shade(c.rgb, gl_FrontFacing ? n : -n, wp, .15, .4) , lit); gl_FragColor = vec4(mist(o, wp), c.a); }` });
  const W = o.w ?? 4, m = new THREE.Mesh(new THREE.PlaneGeometry(W, W * h / w, 24, 1), mat); m.u = mat.uniforms; m.w = W; m.h = W * h / w; m.tex = t; m.ctx = x; return m;
}

/* ---------- solid lettering ---------- */
export function letters(str, L, o = {}) {
  const size = o.size ?? 1, depth = (o.depth ?? .28) * size, g = new THREE.Group(); g.items = [];
  const u = { ...L, face: { value: C(o.face || PAPER) }, side: { value: C(o.side || RED) }, sweep: { value: -9 }, glow: { value: o.glow ?? .28 }, alpha: { value: 1 }, sweepK: { value: 1.6 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true,
    vertexShader: `varying vec3 wp, n, o; varying vec3 lp0; void main(){ o = normal; lp0 = position; vec4 w = modelMatrix * vec4(position, 1.); wp = w.xyz; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 face, side; uniform float sweep, glow, alpha, sweepK; varying vec3 wp, n, o, lp0; ${LIT}
      void main(){ float f = smoothstep(.7, .95, o.z); vec3 b = mix(side * (.55 + .45 * abs(o.y)), face, f); vec3 c = shade(b, normalize(n), wp, .5, .3) * .42 + b * glow;
        float s = wp.x * .9 + wp.y * .45 - sweep; c += face * exp(-s * s * 5.) * sweepK * f; gl_FragColor = vec4(mist(c, wp), alpha); }` });
  let x = 0; const sc = size / ANTON.unitsPerEm;
  for (const ch of str) {
    const gl = ANTON.charToGlyph(ch), adv = gl.advanceWidth * sc * (o.track ?? 1.02);
    if (ch !== ' ') {
      const sp = new THREE.ShapePath();
      for (const c of gl.getPath(0, 0, size).commands) {
        if (c.type === 'M') sp.moveTo(c.x, -c.y); else if (c.type === 'L') sp.lineTo(c.x, -c.y);
        else if (c.type === 'Q') sp.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y); else if (c.type === 'C') sp.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y);
      }
      const geo = new THREE.ExtrudeGeometry(sp.toShapes(false), { depth, bevelEnabled: true, bevelThickness: size * .02, bevelSize: size * .012, bevelSegments: 2, curveSegments: 8 });
      geo.translate(-adv / 2, 0, -depth);
      const m = new THREE.Mesh(geo, mat); m.home = V(x + adv / 2, 0, 0); m.position.copy(m.home); m.frustumCulled = false; g.add(m); g.items.push(m);
    }
    x += adv;
  }
  g.width = x; g.u = u;
  if (o.center) g.items.forEach((m) => { m.home.x -= x / 2; m.position.x -= x / 2; });
  return g;
}

/* ---------- weather and air ---------- */
const HASH = 'vec4 h4(float n){ return fract(sin(vec4(n, n + 7.3, n + 19.1, n + 41.7) * vec4(12.9898, 78.233, 37.719, 93.989)) * 43758.5453); }';
const QUAD = new THREE.PlaneGeometry(1, 1);
function swarm(count, L, box, center, vs, fs, uniforms, add = true) {
  const g = new THREE.InstancedBufferGeometry(); g.index = QUAD.index; g.setAttribute('position', QUAD.attributes.position); g.setAttribute('uv', QUAD.attributes.uv);
  g.setAttribute('id', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i + 1), 1)); g.instanceCount = count;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { ...L, box: { value: box }, ctr: { value: center }, ...uniforms }, vertexShader: vs, fragmentShader: fs }));
  m.frustumCulled = false; m.renderOrder = 50; m.u = m.material.uniforms; return m;
}
const GLOW = `uniform vec4 lp[4]; uniform vec3 lc[4]; vec3 gather(vec3 p){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { float q = distance(lp[i].xyz, p); c += lc[i] / (1. + pow(q / lp[i].w, 2.) * 3.); } return c; }`;
export const rain = (L, count, box, center, o = {}) => swarm(count, L, box, center,
  `attribute float id; uniform vec3 box, ctr, vel; uniform float time, len, wid; uniform vec3 base; varying vec2 u; varying vec3 col; ${HASH} ${GLOW}
   void main(){ u = uv; vec4 r = h4(id * 1.37); vec3 v = vel * (.8 + .4 * r.w); vec3 p = (fract(r.xyz + v * time / box) - .5) * box + ctr;
     vec3 dir = normalize(v), side = normalize(cross(dir, cameraPosition - p)); float dist = distance(cameraPosition, p);
     vec3 q = p + dir * position.y * len * (.6 + r.w) + side * position.x * wid * (1. + dist * .06);
     col = (base + gather(p) * .22) * smoothstep(.4, 2., dist) * (.35 + .65 * r.x); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`,
  `varying vec2 u; varying vec3 col; uniform float k; void main(){ float a = smoothstep(0., .5, .5 - abs(u.x - .5)) * smoothstep(0., .35, u.y) * smoothstep(1., .6, u.y); gl_FragColor = vec4(col * a * k, 1.); }`,
  { vel: { value: o.vel || V(-2.2, -17, 0) }, len: { value: o.len ?? .55 }, wid: { value: o.wid ?? .012 }, base: { value: o.base || V(.05, .07, .1) }, k: { value: o.k ?? 1 } });
/** Dust in the beam, or embers. Close to the lens it opens into soft discs. */
export const motes = (L, count, box, center, o = {}) => swarm(count, L, box, center,
  `attribute float id; uniform vec3 box, ctr, vel; uniform float time, size; uniform vec3 base; varying vec2 u; varying vec3 col; ${HASH} ${GLOW}
   void main(){ u = uv; vec4 r = h4(id * 2.11); vec3 p = (fract(r.xyz + vel * time * (.4 + r.w) / box) - .5) * box + ctr; p += .14 * vec3(sin(time * .9 + r.x * 40.), cos(time * .7 + r.y * 40.), sin(time * .5 + r.z * 40.));
     float s = size * (.35 + 1.4 * r.w * r.w); vec4 v = viewMatrix * vec4(p, 1.); v.xy += position.xy * s; float d = -v.z;
     col = (base + gather(p)) * smoothstep(.25, 1.2, d) * (.55 + .45 * sin(time * (3. + r.x * 5.) + r.y * 30.)); gl_Position = projectionMatrix * v; }`,
  `varying vec2 u; varying vec3 col; uniform float k; void main(){ float r = length(u - .5) * 2.; float a = smoothstep(1., .72, r) * .5 + exp(-r * r * 9.); gl_FragColor = vec4(col * a * k, 1.); }`,
  { vel: { value: o.vel || V(.1, .12, .05) }, size: { value: o.size ?? .03 }, base: { value: o.base || V(.02, .02, .02) }, k: { value: o.k ?? 1 } });
/** Debris thrown out from a point at a given moment. */
export const burst = (L, count, at, o = {}) => swarm(count, L, V(1, 1, 1), at,
  `attribute float id; uniform vec3 ctr, base; uniform float time, t0, force, size, grav, flat_; varying vec2 u; varying vec3 col; varying float al; ${HASH}
   void main(){ u = uv; vec4 r = h4(id * 3.17), r2 = h4(id * 5.31); float t = max(time - t0, 0.); float a = r.x * 6.2832, z = mix(r.y * 2. - 1., .0, flat_); vec3 d = normalize(vec3(cos(a), sin(a), z + .001));
     float dr = (1. - exp(-t * 3.2)) / 3.2; vec3 p = ctr + d * force * (.15 + r.z * r.z) * dr * 3. + vec3(0., -grav * t * t, 0.);
     float s = size * (.3 + r2.x * r2.x * 2.) * step(.0001, t); vec4 v = viewMatrix * vec4(p, 1.); v.xy += position.xy * s; col = base * (.5 + r2.y); al = exp(-t * (1.2 + r2.z * 2.)); gl_Position = projectionMatrix * v; }`,
  `varying vec2 u; varying vec3 col; varying float al; uniform float ink; void main(){ float r = length(u - .5) * 2.; float a = smoothstep(1., .6, r) * al; if (a < .01) discard; gl_FragColor = vec4(col * mix(a, 1., ink), a); }`,
  { base: { value: o.base || V(4, 1.6, .3) }, t0: { value: 0 }, force: { value: o.force ?? 3 }, size: { value: o.size ?? .035 }, grav: { value: o.grav ?? 1.2 }, flat_: { value: o.flat ?? 0 }, ink: { value: o.ink ? 1 : 0 } }, !o.ink);

let _noise;
export function noiseTex() {
  if (_noise) return _noise;
  const N = 256, a = new Float32Array(N * N), lat = (o) => { const P = 4 << o, g = Float32Array.from({ length: P * P }, (_, i) => rnd(i + o * 977.7)); return (x, y) => { x *= P / N; y *= P / N; const i = x | 0, j = y | 0, s = (f) => f * f * (3 - 2 * f), fx = s(x - i), fy = s(y - j), q = (m, n) => g[(n % P) * P + (m % P)]; return mix(mix(q(i, j), q(i + 1, j), fx), mix(q(i, j + 1), q(i + 1, j + 1), fx), fy); }; };
  for (let o = 0; o < 5; o++) { const f = lat(o); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) a[y * N + x] += f(x, y) * .5 ** (o + 1); }
  const d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = clamp(a[i]) * 255, d[i * 4 + 3] = 255;
  _noise = new THREE.DataTexture(d, N, N); _noise.wrapS = _noise.wrapT = THREE.RepeatWrapping; _noise.magFilter = THREE.LinearFilter; _noise.minFilter = THREE.LinearMipmapLinearFilter; _noise.generateMipmaps = true; _noise.needsUpdate = true; return _noise;
}
const PLAIN = 'varying vec2 u; varying vec3 wp; void main(){ u = uv; vec4 w = modelMatrix * vec4(position, 1.); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
export function smoke(L, w, h, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...L, nz: { value: noiseTex() }, k: { value: o.k ?? .5 }, sc: { value: o.sc ?? 1 }, rise: { value: o.rise ?? .06 }, seed: { value: o.seed ?? 0 } }, vertexShader: PLAIN,
    fragmentShader: `uniform sampler2D nz; uniform float k, sc, rise, seed, time; varying vec2 u; varying vec3 wp; ${GLOW}
      void main(){ vec2 q = u * sc + seed; float a = texture2D(nz, q + vec2(time * .013, -time * rise)).r; float b = texture2D(nz, q * 1.9 + a * .35 + vec2(-time * .02, -time * rise * 1.6)).r;
        float s = smoothstep(.42, .85, a * .55 + b * .6); vec2 e = smoothstep(0., .35, u) * smoothstep(1., .65, u); gl_FragColor = vec4(gather(wp) * s * e.x * e.y * k, 1.); }` }));
  m.renderOrder = 40; m.u = m.material.uniforms; m.frustumCulled = false; return m;
}
/** A cone of projector light from the origin along +z. */
export function beam(L, len, r0, r1, o = {}) {
  const g = new THREE.CylinderGeometry(r1, r0, len, 48, 1, true); g.translate(0, len / 2, 0); g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time: L.time, nz: { value: noiseTex() }, k: { value: o.k ?? 1 }, col: { value: C(o.color || '#ffe2b0') } },
    vertexShader: 'varying vec2 u; varying vec3 wp, n; void main(){ u = uv; vec4 w = modelMatrix * vec4(position, 1.); wp = w.xyz; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D nz; uniform float k, time; uniform vec3 col; varying vec2 u; varying vec3 wp, n; void main(){ float f = pow(abs(dot(n, normalize(cameraPosition - wp))), 2.2); float s = .45 + .9 * texture2D(nz, vec2(u.x * 3. + time * .02, u.y * .7 - time * .05)).r;
      gl_FragColor = vec4(col * f * s * pow(1. - u.y, 1.4) * k, 1.); }` }));
  m.renderOrder = 45; m.u = m.material.uniforms; m.frustumCulled = false; return m;
}
/** Wet floor: the mirrored scene, broken up by ripples. */
export function wetFloor(L, size, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ uniforms: { ...L, refl: { value: null }, res: { value: new THREE.Vector2(1, 1) }, nz: { value: noiseTex() }, k: { value: o.k ?? .7 } }, vertexShader: PLAIN,
    fragmentShader: `uniform sampler2D refl, nz; uniform vec2 res; uniform float k; varying vec2 u; varying vec3 wp; ${LIT}
      void main(){ vec2 q = wp.xz * .23; float a = texture2D(nz, q + time * .01).r - .5, b = texture2D(nz, q * 3.1 - time * .02).r - .5; float puddle = smoothstep(.36, .62, texture2D(nz, wp.xz * .06).r);
        vec2 s = gl_FragCoord.xy / res + vec2(a * .035 + b * .02, a * .05 + b * .03) * (1.2 - .8 * puddle); vec3 c = vec3(0.);
        for (int i = 0; i < 6; i++) { float o = (float(i) - 2.5) * mix(.014, .004, puddle); c += texture2D(refl, s + vec2(o * .15, o)).rgb; } c /= 6.;
        float fr = mix(.35, 1., pow(1. - max(normalize(cameraPosition - wp).y, 0.), 3.)); vec3 g = vec3(.02, .018, .026) * (.6 + b) ; vec3 n = normalize(vec3(a, 1., b));
        gl_FragColor = vec4(mist(shade(g, n, wp, .06, .2) + c * k * fr * mix(.45, 1., puddle), wp), 1.); }` }));
  m.rotation.x = -Math.PI / 2; m.u = m.material.uniforms; m.frustumCulled = false; return m;
}
/** A glowing neon tube through the given points. */
export function neon(points, color, r = .02) {
  const p = new THREE.CurvePath(); for (let i = 1; i < points.length; i++) p.add(new THREE.LineCurve3(points[i - 1], points[i]));
  const m = new THREE.Mesh(new THREE.TubeGeometry(p, points.length * 12, r, 6, false), new THREE.ShaderMaterial({ uniforms: { col: { value: C(color) }, k: { value: 1 } }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 col; uniform float k; void main(){ gl_FragColor = vec4(mix(col, vec3(1.), clamp(k * .06, 0., .35)) * k, 1.); }' }));
  m.u = m.material.uniforms; m.frustumCulled = false; return m;
}
export function box(L, w, h, d, color, gloss = .4, glow = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.ShaderMaterial({ uniforms: { ...L, col: { value: C(color) }, gloss: { value: gloss }, glow: { value: glow } }, vertexShader: 'varying vec3 wp, n; void main(){ vec4 w = modelMatrix * vec4(position, 1.); wp = w.xyz; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `uniform vec3 col; uniform float gloss, glow; varying vec3 wp, n; ${LIT} void main(){ gl_FragColor = vec4(mist(shade(col, normalize(n), wp, gloss, .1) + col * glow, wp), 1.); }` }));
  m.u = m.material.uniforms; m.frustumCulled = false; return m;
}

/* ---------- crisp type drawn over the picture (1920x1080 units) ---------- */
export function text(x, str, px, py, font, color, o = {}) {
  x.save(); x.font = font; x.textAlign = o.align || 'left'; x.textBaseline = 'alphabetic'; x.letterSpacing = o.track || '0px'; x.globalAlpha = o.a ?? 1;
  if (o.blur) { x.shadowColor = o.shadow || 'rgba(0,0,0,.9)'; x.shadowBlur = o.blur; }
  x.fillStyle = color; x.fillText(str, px, py); x.restore();
}
