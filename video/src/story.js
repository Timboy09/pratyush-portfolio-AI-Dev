// The vertical cut (1080x1920, 47.5 s). The real app runs on a solid phone, and the characters climb out of it.
// 96 BPM at 24 fps is exactly 15 frames a beat, so every cut and hit sits on the beat grid.
import * as THREE from 'three';
import * as K from './kit.js';
const { V, C, RED, GOLD, PINK, TEAL, PAPER, lin, mix, clamp, smooth, outExpo, inExpo, inOut, back, hit, wob, rnd, light, shake, text } = K;
const P = Math.PI, stage = (fov) => ({ scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(fov, 9 / 16, .05, 200), L: K.lights() });
const flick = (t, s = 0) => .88 + .12 * Math.sin(t * 1.9 + s) * Math.sin(t * .73 + s * 2);
const word = (g, t, at, o = {}) => g.items.forEach((m, i) => { const a = at + i * (o.step ?? .6), k = outExpo(t, a, a + (o.dur ?? 9)); m.visible = t >= a - .5; m.position.set(m.home.x + (1 - k) * (o.dx ?? 0), m.home.y + (1 - k) * (o.dy ?? 1), m.home.z + (1 - k) * (o.dz ?? 5)); m.rotation.set((1 - k) * (o.rx ?? -1.1), (1 - k) * .8 * (i % 2 ? 1 : -1), 0); });
const beat = (t, d = 4) => { const x = ((t % 15) + 15) % 15; return Math.exp(-x / d); };
export const SCUT = [0, 60, 180, 300, 420, 480, 570, 780, 870, 960, 1020, 1140];

/* ---------- the phone ---------- */
const PW = 2, PH = 2 * 844 / 390;
function rounded(w, h, r) { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -P / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, P / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, P / 2, P); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, P, 1.5 * P); return s; }
function phone(L) {
  const g = new THREE.Group(), body = K.box(L, 1, 1, 1, '#2a2530', 2.2); body.geometry = new THREE.ExtrudeGeometry(rounded(PW + .11, PH + .11, .33), { depth: .16, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 4, curveSegments: 14 }); body.geometry.translate(0, 0, -.2);
  const u = { ...L, map: { value: null }, k: { value: 1 }, glare: { value: 0 }, low: { value: 0 } };
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.ShaderMaterial({ transparent: true, uniforms: u, vertexShader: 'varying vec2 u; varying vec3 wp, n; void main(){ u = uv; vec4 w = modelMatrix * vec4(position, 1.); wp = w.xyz; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D map; uniform float k, glare, low; varying vec2 u; varying vec3 wp, n; void main(){ vec2 s = vec2(${PW.toFixed(3)}, ${PH.toFixed(3)}), p = abs((u - .5) * s) - s * .5 + .27; float d = length(max(p, 0.)) - .27; if (d > 0.) discard;
      vec3 c = texture2D(map, u, -.6).rgb; vec2 q = (u - vec2(.5, .9885)) * s; float isl = length(max(abs(q) - vec2(.1, .0), 0.)) - .03; c *= smoothstep(-.004, .004, isl);
      c *= mix(1., smoothstep(.3, .44, u.y) * .92 + .08, low); vec3 v = normalize(cameraPosition - wp); float f = pow(1. - max(dot(n, v), 0.), 3.); float st = u.x * .9 + u.y * .5 - glare; gl_FragColor = vec4(c * k + vec3(1., .85, .75) * (exp(-st * st * 34.) * .08 + f * .1), 1.); }` }));
  scr.position.z = .002; scr.renderOrder = 4; body.renderOrder = 3; g.add(body, scr); g.u = u; return g;
}
/** Film frame -> app recording frame. The recordings are real captures of the app (capture/phone.cjs). */
const TL = new THREE.TextureLoader(), held = new Map();
async function ui(A, clip, i, n) {
  const key = `${clip}/${String(clamp(Math.floor(i), 0, n - 1)).padStart(4, '0')}`; if (held.has(key)) return held.get(key);
  const t = await TL.loadAsync(`${A}app/${key}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; for (const [k, v] of held) { v.dispose(); held.delete(k); } held.set(key, t); return t;
}
const show = (A, ph, map) => async (f) => { ph.u.map.value = await ui(A, ...map(f)); };
async function backdrop(A, name, L, o = {}) { const p = await K.painting(A, name, L, { w: o.w || 22, disp: o.disp ?? 2, seg: 100, glow: o.glow ?? .25, wrap: .7, gloss: .2, blur: o.blur ?? 2.4, nk: .7 }); p.position.set(o.x || 0, o.y || 0, o.z ?? -6); p.u.tint.value.setScalar(o.tint ?? .7); return p; }
const heads = (L, rows, y, size = .74, max = 2.75) => rows.map(([s, col], i) => { const g = K.letters(s, L, { size, depth: .3, face: col, center: true, glow: .42 }), bb = new THREE.Box3().setFromObject(g); g.scale.setScalar(Math.min(1, max / (bb.max.x - bb.min.x))); g.position.set(0, y - i * size * 1.02, 0); g.items.forEach((m) => (m.renderOrder = 30)); return g; });

/* 1 -- 0.0 s. Four pairs of eyes, and a sentence you have to finish. */
async function hook(A) {
  const s = stage(40), { scene, camera, L } = s, cy = { bhai: [.68, .4, 7.4], pandit: [.48, .575, 6.1], kaala: [.635, .6, 9], coach: [.575, .43, 7.2] }, rows = [['bhai', RED, 1, 2.78, 0], ['pandit', GOLD, -1, 1.36, 0.01], ['kaala', TEAL, 1, -1.5, 8], ['coach', PINK, -1, -2.94, 16]], st = [];
  for (const [n, col, dir, y, at] of rows) { const g = new THREE.Group(), f = await K.painting(A, 'eyes-' + n, L, { w: cy[n][2], disp: .7, seg: 180, gloss: .7, wrap: .15, nk: 1.2 }); f.u.win.value.set(.5, cy[n][1], .5, .69 / f.h); f.position.set(-(cy[n][0] - .5) * f.w, -(cy[n][1] - .5) * f.h, 0); const r = (q) => { const m = K.neon([V(-4, q, .2), V(4, q, .2)], col, .02); m.u.k.value = 2.6; return m; }; g.add(f, r(.7), r(-.7)); Object.assign(g, { y, at, dir, f }); scene.add(g); st.push(g); }
  const pov = K.letters('POV:', L, { size: .5, depth: .2, face: PAPER, glow: .5, center: true }), a = K.letters('THE PAINTING', L, { size: .64, depth: .26, face: PAPER, glow: .45, center: true }), b = K.letters('TEXTS BACK.', L, { size: .7, depth: .26, face: GOLD, glow: .5, center: true }); pov.position.set(0, .02, .7); a.position.set(0, -.14, .7); b.position.set(0, -.83, .7); pov.position.y = .47; [pov, a, b].forEach((q) => { q.items.forEach((m) => (m.renderOrder = 30)); scene.add(q); });
  const em = K.motes(L, 150, V(5, 8, 3), V(0, 0, 1.6), { size: .035, k: .7 }); scene.add(em);
  
  return { ...s, update(t, k) {
    L.time.value = t / 24; L.amb.value.setScalar(.13); const sw = ((t * .22) % 8) - 4; light(L, 0, sw, 1, 2.4, 3, '#ffe0b4', 1.7); light(L, 1, -2.6, -2, 1.4, 2.6, PINK, 1.3); light(L, 2, 2.6, 2, 1.4, 2.6, '#39b8ff', 1.2); light(L, 3, 0, 0, 3, 2, '#ffd9a0', .5);
    const out = lin(t, 47, 60) ** 3;
    st.forEach((g) => { const e = g.at > 1 ? outExpo(t, g.at, g.at + 9) : 1, d = lin(t, g.at, 60); g.visible = t >= g.at - .5; g.position.set(g.dir * ((1 - e) * 7 + mix(.16, -.16, d)), g.y + Math.sign(g.y) * out * 3.4, (1 - e) * 1.5 + out * 2); g.f.u.tint.value.setScalar(1 + 1.3 * hit(t, g.at + 2, 3)); });
    word(pov, t, -12, { step: .3 }); word(a, t, 3, { step: .5 }); word(b, t, 20, { step: .5, dy: -1 }); b.u.sweep.value = mix(-4, 4, lin(t, 32, 46));
    camera.position.set(mix(-.25, .2, lin(t, 0, 60)), 0, mix(10.4, 9.7, lin(t, 0, 47)) - out * 6); camera.lookAt(0, 0, 0); camera.rotateZ(mix(-.03, .03, lin(t, 0, 60)) + out * .3); [8, 16].forEach((x) => shake(camera, t, x + 2, .06, 3));
    Object.assign(k, { focus: camera.position.z, aperture: .03, bloom: .55, streak: .3, vig: .5, ca: .007, shutter: .8, exposure: 1.1, fade: t < 56.5 ? 1 : 0 });
  } };
}

/* 2 -- The drop. The phone lands, the name lands, the cast climbs out. */
async function drop(A) {
  const s = stage(40), { scene, camera, L } = s; scene.add(await backdrop(A, 'hero', L, { w: 30, x: -1.5, y: .6, z: -9, blur: 3.4, glow: .5, tint: .55 }));
  const ph = phone(L); scene.add(ph); const [c, m] = heads(L, [['CINE', PAPER], ['MACHINE', GOLD]], 2.12, 1.04, 3.6); c.position.z = m.position.z = -.9; scene.add(c, m);
  const cast = []; for (const [n, x, y, z, w, at] of [['bhai', -1.42, -1.9, .9, 2.5, 120], ['coach', 1.5, -1.75, .75, 2.5, 135], ['pandit', -1.55, .55, -.5, 2.2, 150], ['kaala', 1.6, .75, -.6, 2.5, 165]]) { const p = await K.person(A, n, L, { w, disp: .5, seg: 120, breathe: .02 }); Object.assign(p, { home: V(x, y, z), at }); p.renderOrder = z > 0 ? 12 : 2; scene.add(p); cast.push(p); }
  const rn = K.rain(L, 1000, V(12, 14, 12), V(0, 0, 0), { k: 1.1 }), em = K.motes(L, 160, V(6, 9, 6), V(0, 0, 2), { size: .045, k: .7 }), bu = K.burst(L, 420, V(0, 0, .6), { force: 7, size: .05, base: V(7, 3, .7) }); bu.u.t0.value = 62 / 24; scene.add(rn, em, bu);
  return { ...s, prepare: show(A, ph, (f) => ['home', f < 72 ? 4 : (f - 72) * 1.35 + 4, 150]),
    update(t, k) {
      L.time.value = t / 24; const e = outExpo(t, 60, 84), d = lin(t, 60, 180), b = beat(t);
      L.amb.value.set(.36, .36, .5).multiplyScalar(1 + hit(t, 60, 4) * 2); light(L, 0, -3, 3, 4, 4, '#ffb060', 1.5); light(L, 1, 3.2, 2, 3, 4, PINK, 1.1 + b * .8); light(L, 2, 0, -.5, 3.4, 3, '#ffe0c0', .9); light(L, 3, 2, 7, 3, 8, '#a9c8ff', hit(t, 60, 3) * 3 + hit(t, 120, 3) * 2);
      ph.position.set(0, mix(-5.5, -1.12, e) + wob(t / 24) * .04, mix(5, .2, e)); ph.rotation.set(mix(-1.2, -.05, e) + b * .02, mix(-8.2, mix(-.32, .26, smooth(t, 84, 176)), e), mix(.8, mix(.05, -.05, d), e)); ph.scale.setScalar(1.0 * (1 + b * .018)); ph.u.glare.value = mix(-.6, 1.8, lin(t, 84, 124));
      word(c, t, 60, { step: .8 }); word(m, t, 64, { step: .8, dy: -1 }); c.u.sweep.value = m.u.sweep.value = mix(-4, 5, lin(t, 94, 116));
      cast.forEach((p, i) => { const q = back(t, p.at - 1, p.at + 12, 1.7); p.visible = t >= p.at - 1; p.position.set(mix(0, p.home.x, q), mix(-.7, p.home.y, q) + Math.sin(clamp(q) * P) * .5, mix(.3, p.home.z, q) + Math.sin(clamp(q) * P) * 1.2); p.scale.setScalar(mix(.12, 1, q) * (1 + b * .012)); p.rotation.z = (1 - q) * (i % 2 ? -.8 : .8); p.u.tint.value.setScalar(1.05 + 1.4 * hit(t, p.at + 2, 4)); });
      camera.position.set(mix(.9, -.35, smooth(t, 60, 180)), mix(-.6, .15, e), mix(6.5, 9.9, e) - d * .5); camera.lookAt(0, .02, 0); camera.rotateZ(mix(.25, .012 * wob(t / 15), e)); shake(camera, t, 62, .2, 5); cast.forEach((p) => shake(camera, t, p.at + 1, .06, 4));
      Object.assign(k, { focus: camera.position.z - .2, aperture: .04, bloom: .55, streak: .35, vig: .55, shutter: .7, exposure: 1.05, flash: [1, .92, .8, hit(t, 60, 2.4)], ca: .007 + .05 * hit(t, 60, 5) });
    } };
}

/* 3 -- Painted people, real voices. */
async function hall(A) {
  const s = stage(44), { scene, camera, L } = s; L.fog.value.set(.012, .009, .022, .03); const gap = 5.0, st = [], cast = [['pandit', ['PANDIT JI'], '#ff7a1a', 178], ['kaala', ['CAPTAIN', 'KAALA'], '#22c8ea', 224], ['bhai', [], '#ff2a22', 286]];
  for (const [i, [n, en, col, at]] of cast.entries()) {
    const g = new THREE.Group(); g.position.set(i * gap, 3.0, 0); const bg = await K.painting(A, n, L, { map: n + '-bg.jpg', w: 4.0, disp: 0, seg: 2, blur: 1.2, wrap: .8, nk: .15, glow: .35 }); bg.position.z = -.95; bg.scale.setScalar(1.18); bg.u.win.value.set(.5, .5, .424, .424); bg.u.edge.value = .002;
    const w = 3.4, h = w * 1.356, me = await K.person(A, n, L, { w: 3.62, disp: .8, breathe: .028, seg: 120 }); me.renderOrder = 5; const T = .13; for (const [x, y, a, b] of [[0, h / 2 + T / 2, w + 2 * T, T], [0, -h / 2 - T / 2, w + 2 * T, T], [-w / 2 - T / 2, 0, T, h], [w / 2 + T / 2, 0, T, h]]) { const q = K.box(L, a, b, 1.25, '#20151a', .9); q.position.set(x, y, -.4); g.add(q); }
    const r = .12, tube = K.neon([V(-w / 2 - r, -h / 2 - r, .27), V(w / 2 + r, -h / 2 - r, .27), V(w / 2 + r, h / 2 + r, .27), V(-w / 2 - r, h / 2 + r, .27), V(-w / 2 - r, -h / 2 - r, .27)], col, .024);
    const nm = en.map((q, j) => { const l = K.letters(q, L, { size: i ? .82 : .74, depth: .36, face: col, side: '#7a1410', center: true, glow: .34 }); l.position.set(i * gap, .08 + (en.length - 1 - j) * .84, 1.2 + (j ? .15 : 0)); l.items.forEach((m) => (m.renderOrder = 10)); scene.add(l); return l; }); g.add(bg, me, tube); scene.add(g); st.push({ bg, me, tube, nm, col, at });
  }
  const wall = K.box(L, 50, 16, .2, '#1b1220', .1); wall.position.set(5, 5, -2.4); const floor = K.wetFloor(L, 60, { k: .95 }); floor.position.x = 5; const rn = K.rain(L, 1100, V(14, 11, 9), V(0, 5, 2), { k: .9, vel: V(-1, -15, 0) }), em = K.motes(L, 200, V(9, 8, 7), V(0, 3, 2.2), { size: .045, k: .7 }); scene.add(wall, floor, rn, em);
  const bolt = K.neon(Array.from({ length: 64 }, (_, i) => V(gap + 2.5 + Math.sin(i * .21) * .4 + (rnd(i * 3.1) - .5) * .2 + (rnd(Math.floor(i / 6) * 1.7) - .5) * .6, 10 - i * .155, -2)), '#c9e4ff', .022); scene.add(bolt);
  return { ...s, floor, update(t, k) {
    L.time.value = t / 24; const w1 = inOut(t, 216, 231), w2 = inOut(t, 278, 291), pos = w1 + w2, mv = w1 * (1 - w1) * 4 + w2 * (1 - w2) * 4, dive = lin(t, 286, 301) ** 2.4, near = Math.round(pos), ks = t >= 225 ? Math.max(hit(t, 225, 2.4), .8 * hit(t, 230, 2), .45 * hit(t, 238, 4)) : 0, b = beat(t), x = pos * gap, c = st[near], f = smooth(t, c.at, c.at + 5) * flick(t, near);
    const u = near === 0 ? lin(t, 180, 225) : near === 1 ? lin(t, 225, 285) : lin(t, 285, 300), sd = near % 2 ? 1 : -1;
    camera.position.set(x + sd * mix(1.1, .3, u) * (1 - mv * .5), mix(1.5, 2.3, u), mix(9.4, 8.3, u) + mv * .6); camera.position.lerp(V(2 * gap - .1, 4.1, 1.9), dive); camera.lookAt(x * (1 - dive) + dive * (2 * gap - .1), mix(2.72, 4.1, dive), 0); camera.rotateZ(sd * mix(.05, -.02, u) - mv * .12);
    L.amb.value.set(.13, .11, .18).multiplyScalar(1 + ks * 3.4); light(L, 0, near * gap - 2.2, 5.4, 3.8, 3.4, '#ffe2b8', 2.7 * f); light(L, 1, near * gap + 2.4, 2.6, 1.6, 2.1, c.col, (1.4 + b * .7) * f); light(L, 2, near * gap, 1.4, 3.9, 2.6, '#ffe9cf', 1.3 * f); light(L, 3, gap + 2, 8, 2.6, 8, '#bcd8ff', ks * 3.2 + .02); bolt.u.k.value = ks * 22; bolt.visible = ks > .05;
    st.forEach((o, i) => { const v = smooth(t, o.at, o.at + 5), e = back(t, o.at - 1, o.at + 11, 1.6); o.tube.u.k.value = .55 + (2.2 + b * 1.4) * v; o.bg.u.tint.value.setScalar(.6 + .8 * v); o.bg.u.glow.value = .1 + .7 * v; o.me.position.set(0, mix(-.3, -.06, e), mix(-.35, .5, e)); o.me.scale.setScalar(mix(.88, 1.04, e)); o.nm.forEach((l, j) => { word(l, t, o.at + 3 + j * 4, { step: .5, dz: 3, dy: 2, rx: 1.4 }); l.u.sweep.value = i * gap + mix(-4, 5, lin(t, o.at + 14, o.at + 32)); }); });
    rn.u.ctr.value.set(x, 5, 2.4); em.u.ctr.value.set(x, 3, 2.4); if (t >= 225) shake(camera, t, 225, .2, 6);
    Object.assign(k, { focus: camera.position.distanceTo(V(x, camera.position.y, .5)), aperture: .05, bloom: .6, streak: .42 + ks * .4, vig: .55, exposure: 1.12 + ks * .5, shutter: .75 + mv * .2, flash: t < 200 ? [1, .92, .8, hit(t, 180, 2) * .7] : [.8, .9, 1, hit(t, 225, 1.5) * .8] });
  }, overlay(x, t) { for (const [a, b, q] of [[183, 217, '“Aaiye aaiye, beta!”'], [229, 279, '“Aboard the Jalpari…”']]) { const o = lin(t, a, a + 4) * (1 - lin(t, b - 4, b)); if (o > 0) { const y = a < 200 ? 1330 : 1130; x.save(); x.globalAlpha = o * .72; x.fillStyle = '#07050a'; x.beginPath(); x.roundRect(170, y - 70, 740, 100, 50); x.fill(); x.restore(); text(x, q, 540, y, '700 62px SG', PAPER, { align: 'center', a: o }); }; } } };
}

/* 4 -- The app, live. Tell him your name. */
async function chat(A) {
  const s = stage(38), { scene, camera, L } = s, bg = await backdrop(A, 'scene-bhai', L, { w: 24, x: 4.4, y: .4, z: -6.5, blur: 2.6, glow: .35 }); scene.add(bg); const ph = phone(L); scene.add(ph);
  const [a, b] = heads(L, [['TELL HIM', PAPER], ['YOUR NAME.', GOLD]], 1.93, .78); a.position.z = -.75; b.position.z = .75; a.position.y = 2.1; b.position.y = 1.24; scene.add(a, b);
  const em = K.motes(L, 200, V(6, 9, 7), V(0, 0, 1.5), { size: .05, k: .7, vel: V(.2, .25, 0) }), rn = K.rain(L, 500, V(12, 12, 6), V(0, 0, -3), { k: .9 }); scene.add(em, rn);
  return { ...s, prepare: show(A, ph, (f) => ['chat', (f - 300) * 1.25, 150]), update(t, k) {
    L.time.value = t / 24; const e = outExpo(t, 300, 316), z1 = inOut(t, 318, 336), z2 = inOut(t, 345, 362), z3 = inOut(t, 402, 414), b_ = beat(t), off = lin(t, 316, 330) ** 2;
    L.amb.value.set(.3, .27, .36); light(L, 0, -3, 2.6, 3.4, 3.6, '#ffb060', 1.6); light(L, 1, 3, 1, 2.4, 3.2, PINK, 1 + b_ * .8); light(L, 2, 0, -.6, 3, 2.4, '#ffd9b8', .7); light(L, 3, -2.6, -2.6, 1.6, 2.6, '#3a7cff', .9);
    ph.position.set(0, mix(-5, -.78, e) + wob(t / 24) * .03, 0); ph.rotation.set(mix(-1, -.06, e), mix(1.6, mix(.34, -.2, smooth(t, 304, 420)), e), mix(-.5, mix(-.04, .04, lin(t, 300, 420)), e)); ph.u.glare.value = mix(-.6, 1.8, lin(t, 346, 392));
    word(a, t, 299, { step: .4, dur: 7 }); word(b, t, 303, { step: .4, dy: -1, dur: 7 }); a.position.y = 2.1 + off * 3; b.position.y = 1.24 + off * 3.6; a.visible = b.visible = off < 1; a.u.sweep.value = b.u.sweep.value = mix(-4, 4, lin(t, 310, 324));
    const cy = mix(mix(mix(0, -1.58, z1), -.48, z2), -1.26, z3); camera.position.set(mix(-.7, .5, lin(t, 300, 420)), cy * .96, mix(9.4, 5.75, z1) + z2 * .35 - lin(t, 362, 402) * .2); camera.lookAt(0, cy, 0); camera.rotateZ(mix(.05, -.03, lin(t, 300, 420))); shake(camera, t, 345, .05, 4);
    Object.assign(k, { focus: camera.position.z - .02, aperture: .03, bloom: .5, streak: .3, vig: .45, shutter: .5, exposure: 1.05, flash: [1, .3, .15, hit(t, 300, 2.4) * .7] });
  } };
}

/* 5 -- He writes it down. */
async function memory(A) {
  const s = stage(38), { scene, camera, L } = s; scene.add(await backdrop(A, 'scene-bhai', L, { w: 24, x: 4.4, y: .4, z: -6.5, blur: 3, glow: .35 })); const ph = phone(L); scene.add(ph);
  const bhai = await K.person(A, 'bhai', L, { w: 3.7, disp: .8, seg: 110 }); bhai.position.set(.75, .35, -1.6); scene.add(bhai); const [a, b] = heads(L, [['HE WRITES', PAPER], ['IT DOWN.', GOLD]], -1.72, .82); a.position.z = b.position.z = 1; a.position.y = -1.5; b.position.y = -2.28; scene.add(a, b);
  const N = [['Name is Arjun', 435, V(-.36, 1.82, 1.1), .07], ['Lives in Pune', 450, V(.36, .22, 1.35), -.06], ['Interview tomorrow', 465, V(-.06, -.5, 1.5), .04]].map(([en, at, to, rz]) => { const tw = en.length * 50 + 200, n = K.label(tw, 190, (c, x, y) => { c.fillStyle = '#ffeea8'; c.beginPath(); c.roundRect(8, 8, x - 16, y - 16, 22); c.fill(); c.strokeStyle = RED; c.lineWidth = 6; c.setLineDash([16, 11]); c.beginPath(); c.roundRect(20, 20, x - 40, y - 40, 14); c.stroke(); c.setLineDash([]); c.fillStyle = RED; c.font = '500 88px SG'; c.fillText('✎', 46, 126); c.fillStyle = '#1c1016'; c.font = '700 82px SG'; c.fillText(en, 134, 124); }, { L, lit: .5, w: tw / 420 }); n.renderOrder = 32; scene.add(n); return { n, at, to, rz }; });
  const em = K.motes(L, 220, V(6, 9, 7), V(0, 0, 1.5), { size: .05, k: .8 }); scene.add(em);
  return { ...s, prepare: show(A, ph, (f) => ['memory', (f - 420), 60]), update(t, k) {
    L.time.value = t / 24; const m = inOut(t, 426, 444), b_ = beat(t); ph.u.low.value = m; L.amb.value.set(.22, .19, .27); light(L, 0, -2.6, 3, 3.4, 3.6, '#ffc27a', 1.7); light(L, 1, 3.2, 1, .8, 2.8, PINK, 1.2 + b_); light(L, 2, 0, .6, 3.2, 2.2, '#ffe9a6', .8 + b_ * .5); light(L, 3, -3, -2, 2, 2.6, RED, .8);
    ph.position.set(mix(0, -.95, m), mix(-.62, -.35, m), mix(0, -.5, m)); ph.rotation.set(-.05, mix(-.3, .62, m), mix(.04, .07, m)); bhai.position.x = mix(3.6, .75, m); bhai.u.tint.value.setScalar(.9 + b_ * .15);
    N.forEach((n, i) => { const e = back(t, n.at - 7, n.at + 4, 1.5), q = clamp(e); n.n.visible = t >= n.at - 7; n.n.position.set(mix(-.9, n.to.x, e), mix(-.9, n.to.y, e) + wob(t / 24, i) * .03, mix(0, n.to.z, e) + Math.sin(q * P) * 1.1); n.n.scale.setScalar(mix(.3, 1, e)); n.n.rotation.set(Math.sin(q * P) * 1.4, Math.sin(q * P) * 1.6, n.rz); n.n.u.curl.value = Math.sin(q * P) * .3; });
    word(a, t, 436, { step: .5 }); word(b, t, 448, { step: .5, dy: -1 }); a.u.sweep.value = b.u.sweep.value = mix(-4, 4, lin(t, 462, 478));
    camera.position.set(mix(.5, -.25, smooth(t, 420, 480)), .1, mix(7.9, 9.3, m) - lin(t, 444, 480) * .4); camera.lookAt(0, mix(-.4, -.02, m), 0); camera.rotateZ(mix(-.03, .03, m)); [435, 450, 465].forEach((x) => shake(camera, t, x, .035, 3));
    Object.assign(k, { focus: camera.position.z - 1.35, aperture: .035, bloom: .5, streak: .3, vig: .55, shutter: .7, exposure: 1.08 });
  } };
}

/* 6 -- Now ask him. The camera falls into the screen. */
async function ask(A) {
  const s = stage(38), { scene, camera, L } = s, bg = await backdrop(A, 'scene-bhai', L, { w: 24, x: 4.4, y: .4, z: -6.5, blur: 3, glow: .3 }); scene.add(bg); const ph = phone(L); scene.add(ph); const [a, b] = heads(L, [['NOW', PAPER], ['ASK HIM.', GOLD]], 2, .9); a.position.y = 2.12; b.position.y = 1.12; a.position.z = -.75; b.position.z = .8; scene.add(a, b); const em = K.motes(L, 160, V(6, 9, 7), V(0, 0, 1.5), { size: .05, k: .6 }); scene.add(em);
  return { ...s, prepare: show(A, ph, (f) => (f < 540 ? ['ask', (f - 480) * 1.27, 76] : ['cinema', (f - 540) * 1.4 + 2, 44])), update(t, k) {
    L.time.value = t / 24; const z = inOut(t, 494, 512), dim = lin(t, 515, 536), v = lin(t, 546, 570) ** 2.6, h = hit(t, 540, 4);
    L.amb.value.set(.26, .23, .32).multiplyScalar(1 - dim * .75); light(L, 0, -3, 2.6, 3.4, 3.6, '#ffb060', 1.4 * (1 - dim * .8)); light(L, 1, 3, 1, 2.4, 3.2, PINK, 1.1 * (1 - dim * .8)); light(L, 2, 0, -.6, 3, 2.4, '#ffd9b8', .6 + h); light(L, 3, -2.6, -2.6, 1.6, 2.6, '#3a7cff', .7); bg.u.glow.value = .3 * (1 - dim);
    ph.position.set(0, mix(-.78, 0, inOut(t, 532, 548)), 0); ph.rotation.set(-.05 * (1 - v), mix(-.42, .22, smooth(t, 480, 536)) * (1 - inOut(t, 536, 556)), mix(.05, 0, lin(t, 480, 546))); ph.u.k.value = 1 + h * .6;
    word(a, t, 479, { step: .7, dur: 7 }); word(b, t, 482, { step: .5, dy: -1, dur: 7 }); const off = lin(t, 495, 509) ** 2; a.position.y = 2.12 + off * 3; b.position.y = 1.12 + off * 3.6; a.u.sweep.value = b.u.sweep.value = mix(-4, 4, lin(t, 496, 514));
    camera.position.set(mix(.6, -.2, smooth(t, 480, 540)) * (1 - v), mix(.1, -1.14, z) * (1 - inOut(t, 530, 548)), mix(9.4, 5.9, z) + inOut(t, 530, 546) * 2.2 - v * 6.4); camera.lookAt(0, mix(0, -1.11, z) * (1 - inOut(t, 530, 548)), 0); camera.rotateZ(mix(-.04, .03, smooth(t, 480, 540)) * (1 - v)); shake(camera, t, 515, .04, 4);
    Object.assign(k, { focus: Math.max(.5, camera.position.length()), aperture: .04 * (1 - v), bloom: .5 + v, streak: .3 + v, vig: .55 + dim * .3, shutter: .7, exposure: 1.05, flash: [0, 0, 0, lin(t, 566, 570)] });
  } };
}

/* 7 -- He answers. */
const SAY = [['Arre', 0], ['Arjun,', .58], ['tera', 2.21], ['naam', 2.64], ['aur', 3.38], ['tera', 3.64], ['kal ka', 4.14], ['interview,', 4.62], ['dono', 5.52], ['mere', 6.06], ['dimaag', 6.4], ['mein', 6.94], ['chhap', 7.2], ['gaye hain.', 7.5]], AT = 572, T = (s) => AT + s * 24;
let ENV = null; export const setStoryEnv = (e) => { ENV = e; }; const env = (t) => { if (!ENV || t < AT) return 0; const i = clamp(t - AT, 0, ENV.length - 1.01), a = Math.floor(i); return mix(ENV[a], ENV[a + 1] ?? 0, i - a); };
async function payoff(A) {
  const s = stage(30), { scene, camera, L } = s, m = await K.painting(A, 'scene-bhai', L, { w: 16, disp: 2.4, seg: 320, glow: .12, gloss: .06, wrap: 1, nk: .42 }); scene.add(m); const fr = new Map();
  const at = (f) => (f < 573 ? mix(33, 42, lin(f, 570, 573)) : f < 592 ? mix(42, 57, lin(f, 573, 592)) : mix(57, 146, lin(f, 592, 780))), load = async (i) => { if (!fr.has(i)) { const x = await TL.loadAsync(`${A}seq/${String(i + 1).padStart(4, '0')}.jpg`); x.colorSpace = THREE.SRGBColorSpace; fr.set(i, x); } return fr.get(i); };
  m.u.map2 = { value: null }; m.u.mx = { value: 0 }; m.material.fragmentShader = m.material.fragmentShader.replace('uniform sampler2D map, nrm;', 'uniform sampler2D map, map2, nrm, dep; uniform float mx;').replace('vec4 c = texture2D(map, u, blur);', 'float far = (1. - smoothstep(.42, .6, texture2D(dep, u).r)) * 1.9; vec4 c = mix(texture2D(map, u, far), texture2D(map2, u, far), mx);');
  const sm = K.smoke(L, 6, 6, { k: .11, sc: .7, rise: .09 }); sm.position.set(-1.4, -.4, 3); const rn = K.rain(L, 600, V(10, 12, 6), V(0, 0, 4), { k: .7, vel: V(-1.6, -14, 0) }), em = K.motes(L, 130, V(6, 8, 5), V(-1, 0, 4.5), { size: .055, k: .55, vel: V(.05, .16, 0) }); scene.add(sm, rn, em);
  return { ...s, prepare: async (f) => { const x = at(f), i = Math.floor(x); m.u.map.value = await load(i); m.u.map2.value = await load(i + 1); m.u.mx.value = x - i; for (const [k, v] of fr) if (k < i) { v.dispose(); fr.delete(k); } },
    update(t, k) {
      L.time.value = t / 24; const d = lin(t, 570, 780), e = smooth(t, 570, 772), v = env(t), aj = hit(t, T(.58), 14), ch = hit(t, T(7.2), 9);
      L.amb.value.set(.62, .6, .7).multiplyScalar(mix(.82, .64, e)); light(L, 0, -3.9, 2.7, 3.3, 3.2, '#ffb765', flick(t * .5) + .3 * v + aj * .4 + ch * .9); light(L, 1, -1, .6, 4.4, 2.4, '#ffd9a8', .5 * e + .3 * v); light(L, 2, 1.8, .4, 2.6, 2.6, PINK, .7); light(L, 3, 1.5, 2.6, 1.8, 2, '#4a7dff', .5);
      camera.position.set(mix(-1.5, -1.15, e), mix(.1, 1.0, e), mix(14.2, 9.4, e * .6 + d * .4)); camera.lookAt(mix(-1.35, -1.2, e), mix(-.05, .82, e), .4); camera.rotateZ(mix(.02, -.012, e)); shake(camera, t, T(7.2), .03, 7);
      Object.assign(k, { focus: camera.position.z - .9, aperture: .045, bloom: .42, streak: .2 + ch * .25, vig: mix(.5, .8, e), exposure: 1.05, flash: [0, 0, 0, 1 - lin(t, 570, 575)], fade: t < 776.5 ? 1 : 0 });
    },
    overlay(x, t) {
      const g = x.createLinearGradient(0, 1050, 0, 1750); g.addColorStop(0, 'rgba(6,3,10,0)'); g.addColorStop(.45, 'rgba(6,3,10,.62)'); g.addColorStop(1, 'rgba(6,3,10,.75)'); x.fillStyle = g; x.globalAlpha = lin(t, 570, 576) * (t < 776.5 ? 1 : 0); x.fillRect(0, 1050, 1080, 870); x.globalAlpha = 1;
      const a = 1 - lin(t, T(8.35), T(8.6)); if (a <= 0 || t >= 776.5) return; const beats = [[0, 1, 'Arre… Arjun!'], [1, 2], [2, 5, 'Your name…'], [5, 8, '…your interview tomorrow…'], [8, 10, 'both are printed'], [10, 12], [12, 14, 'in my mind.']], big = [0, 1, 12];
      const lines = [[[0, 2]], [[2, 5], [5, 8]], [[8, 10], [10, 12]], [[12, 14]]], n = t < T(2.1) ? 0 : t < T(5.42) ? 1 : t < T(7.1) ? 2 : 3, size = n % 3 ? 94 : 130, font = `400 ${size}px Anton`;
      lines[n].forEach(([p, q], r) => { x.font = font; x.letterSpacing = '2px'; const w = SAY.slice(p, q), sp = size * .26, ws = w.map(([y]) => x.measureText(y.toUpperCase()).width), tot = ws.reduce((u, v) => u + v, 0) + sp * (w.length - 1); let px = 540 - tot / 2; w.forEach(([y, at], i) => { const on = lin(t, T(at) - 1, T(at) + 2), gold = y === 'Arjun,' || y === 'chhap' || y === 'interview,' || y === 'naam', z = mix(.75, 1, back(t, T(at) - 1, T(at) + 7, 2.6)); x.save(); x.translate(px + ws[i] / 2, 1350 + r * size * 1.18); x.scale(z, z); text(x, y.toUpperCase(), 0, 0, font, gold ? GOLD : '#fff', { align: 'center', a: a * on, track: '2px', blur: gold ? 44 : 24, shadow: gold ? 'rgba(255,130,10,.8)' : 'rgba(0,0,0,.95)' }); x.restore(); px += ws[i] + sp; }); });
      const en = ['Arre… Arjun!', 'Your name, and your interview tomorrow…', '…both of them are', 'printed in my mind.'][n], at = T([.5, 2.3, 5.5, 7.2][n]); text(x, en, 540, n % 3 ? 1570 : 1450, '500 46px SG', 'rgba(246,234,208,.95)', { align: 'center', a: a * lin(t, at, at + 4), blur: 14 });
    } };
}

/* 8 -- Tap Censor Board. The verdict bursts out of the glass. */
async function censor(A) {
  const s = stage(40), { scene, camera, L } = s, HIT = 825; scene.add(await backdrop(A, 'judges', L, { w: 20, x: .6, y: 1.2, z: -6, blur: 1.4, glow: .2 })); const ph = phone(L); scene.add(ph);
  const cert = await K.painting(A, 'ui', L, { map: 'ui/cert.png', flat: true, w: 3.15, wrap: .55, gloss: .1 }), cg = new THREE.Group(), bk = K.box(L, 3.15, cert.h, .05, '#d9c79a', .1); bk.position.z = -.03; cg.add(bk, cert); [bk, cert].forEach((o) => (o.renderOrder = 14)); scene.add(cg);
  const st = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(.8, .085, 14, 64)), U = K.letters('U', L, { size: 1.05, depth: .16, face: '#ff2a2a', side: '#7c0a10', center: true, glow: .35 }); ring.material = U.items[0].material; ring.frustumCulled = false; U.position.y = -.46; st.add(ring, U); st.traverse((o) => (o.renderOrder = 34)); scene.add(st);
  const [a, b] = heads(L, [['PUT HIM', PAPER], ['ON TRIAL.', GOLD]], 2.05, .84); a.position.y = 1.98; b.position.y = 1.2; a.position.z = b.position.z = .3; scene.add(a, b); const ink = K.burst(L, 320, V(.62, -1.49, 1), { force: 5, size: .06, base: V(.75, .03, .04), ink: 1, flat: .75, grav: 2.4 }), pap = K.burst(L, 200, V(.62, -1.49, 1.1), { force: 7, size: .04, base: V(5, 2.6, 1) }); ink.u.t0.value = pap.u.t0.value = HIT / 24; const em = K.motes(L, 160, V(6, 9, 7), V(0, 0, 2), { size: .04, k: .7 }); scene.add(ink, pap, em);
  return { ...s, prepare: show(A, ph, (f) => ['judge', Math.min(13, f - 780), 26]), update(t, k) {
    L.time.value = t / 24; const e = outExpo(t, 780, 792), c = back(t, 798, 813, 1.3), z = inExpo(t, HIT - 8, HIT), H = hit(t, HIT, 6), q = clamp(c); L.amb.value.set(.24, .19, .24); light(L, 0, 2.4, 3.6, 3.8, 3.6, '#ffe3b6', 1.3 + H * .5); light(L, 1, -3, 1.4, 2.8, 3, GOLD, 1.3); light(L, 2, 2.6, -1.8, 2, 2.6, RED, .06 + H * 1.2); light(L, 3, -2.4, 2.4, -1.4, 3.4, '#ffb868', 2.6);
    ph.position.set(0, mix(-6, -.55, e), mix(0, -1.4, q)); ph.rotation.set(mix(-1, -.05, e) - q * .12, mix(1.5, .2, e) - q * .4, .03); cg.visible = t >= 798; cg.position.set(mix(0, .05, c), mix(-.4, -.86, c), mix(-.1, .55, c) + Math.sin(q * P) * 1.4); cg.scale.setScalar(mix(.25, 1, c)); cg.rotation.set(-.06 + H * .06, mix(1.8, -.14, c), mix(.6, -.035, c));
    st.visible = t > HIT - 8.5; st.position.set(.62, -1.49, mix(7, .86, z)); st.rotation.z = mix(.7, -.2, z); st.scale.setScalar(mix(1.7, 1, z)); word(a, t, 783, { step: .6 }); word(b, t, 792, { step: .6, dy: -1 }); a.u.sweep.value = b.u.sweep.value = mix(-4, 4, lin(t, 836, 854));
    camera.position.set(mix(.5, -.25, smooth(t, 780, 870)), .1, mix(9.8, 9.2, lin(t, 780, 870))); camera.lookAt(0, .02, 0); camera.rotateZ(mix(.05, -.025, smooth(t, 780, 870))); shake(camera, t, HIT, .22, 4.5);
    Object.assign(k, { focus: camera.position.z - .6, aperture: .04, bloom: .5, streak: .32, vig: .55, shutter: .75, exposure: 1.08, ca: .007 + H * .05, flash: [1, .92, .8, hit(t, 780, 2.4)] });
  } };
}

/* 9 -- Type one line, get a star. */
async function factory(A) {
  const s = stage(40), { scene, camera, L } = s; scene.add(await backdrop(A, 'factory', L, { w: 20, x: 0, y: .9, z: -6, blur: 1.6, glow: .15 })); const ph = phone(L); scene.add(ph); const po = await K.painting(A, 'ui', L, { map: 'ui/forged-poster.png', flat: true, w: 2.5, wrap: .8, gloss: .7 }), pg = new THREE.Group(), bk = K.box(L, 2.56, po.h + .06, .05, '#1a2028', .6), w = 1.36, h = po.h / 2 + .11, tb = K.neon([V(-w, -h, 0), V(w, -h, 0), V(w, h, 0), V(-w, h, 0), V(-w, -h, 0)], TEAL, .02); bk.position.z = -.03; pg.add(bk, po, tb); [bk, po, tb].forEach((o) => (o.renderOrder = 14)); scene.add(pg);
  const [a, b] = heads(L, [['ONE LINE IN.', PAPER], ['A STAR OUT.', GOLD]], 2, .74); a.position.y = 1.96; b.position.y = 1.24; a.position.z = b.position.z = 1.2; scene.add(a, b); const bu = K.burst(L, 420, V(.1, -.7, 1), { force: 6.5, size: .05, base: V(1.2, 5, 5) }), b2 = K.burst(L, 260, V(.1, -.7, 1), { force: 6, size: .06, base: V(7, 2.6, .4) }); bu.u.t0.value = b2.u.t0.value = 930 / 24; const em = K.motes(L, 160, V(6, 9, 7), V(0, 0, 2), { size: .045, k: .7 }); scene.add(bu, b2, em);
  return { ...s, prepare: show(A, ph, (f) => ['factory', f < 912 ? (f - 870) * 1.3 : 54 + (f - 912) * 2.2, 110]), update(t, k) {
    L.time.value = t / 24; const e = outExpo(t, 870, 882), z = inOut(t, 874, 888) * (1 - inOut(t, 906, 918)), c = back(t, 924, 938, 1.6), q = clamp(c), b_ = beat(t); L.amb.value.set(.32, .29, .32); light(L, 0, -2.6, 3.4, 3.4, 3.8, '#ffd79a', 1.6); light(L, 1, 3, 1, 2.4, 3, TEAL, .7 + b_ * .7); light(L, 2, 0, -.6, 3.4, 2.6, '#ffe6c4', .7); light(L, 3, -3, -2.4, 2, 2.8, PINK, .9);
    ph.position.set(mix(5, 0, e) - q * .75, -.74, -q * 1.0); ph.rotation.set(-.05, mix(-1.6, mix(-.3, .1, lin(t, 882, 924)), e) + q * .55, mix(.4, -.02, e)); pg.visible = t >= 924; pg.position.set(mix(-.2, .28, c), mix(-.5, -.84, c), mix(0, .7, c) + Math.sin(q * P) * 1.5); pg.scale.setScalar(mix(.3, 1, c) * (1 + b_ * .015)); pg.rotation.set(0, mix(-4.6, mix(-.22, .12, lin(t, 938, 960)), c), mix(.5, .03, c)); po.u.glow.value = .15 + hit(t, 930, 5);
    word(a, t, 872, { step: .45 }); word(b, t, 928, { step: .5, dy: -1 }); a.u.sweep.value = b.u.sweep.value = mix(-4, 4, lin(t, 940, 956));
    camera.position.set(mix(-.4, .3, smooth(t, 870, 960)), .1 - z * .5, mix(9.8, 9.2, lin(t, 870, 960)) - z * 2.1); camera.lookAt(0, .02 - z * .5, 0); camera.rotateZ(mix(-.04, .03, smooth(t, 870, 960))); shake(camera, t, 930, .07, 3);
    Object.assign(k, { focus: camera.position.length() - .4, aperture: .04, bloom: .5, streak: .32, vig: .5, shutter: .75, exposure: 1.08 });
  } };
}

/* 10 -- Six new faces, one on every half beat. */
async function faces(A) {
  const s = stage(40), { scene, camera, L } = s; scene.add(await backdrop(A, 'factory', L, { w: 22, y: .9, z: -7, blur: 3, glow: .1 })); const ph = phone(L); scene.add(ph); const cols = [GOLD, PINK, TEAL, '#ff7a1a', '#7fd84a', '#5aa2ff'], ps = [];
  for (const [i, [n, x, y, z]] of [['moni', -1.0, -2.1, 1.0], ['bhairon', 1.02, -2.05, .95], ['noor', -1.2, -.72, .5], ['asan', 1.22, -.68, .45], ['paati', -1.3, .66, .1], ['dsouza', 1.32, .7, .05]].entries()) { const p = await K.person(A, n, L, { w: 1.72, disp: .36, seg: 80 }); Object.assign(p, { home: V(x, y, z), at: 967.5 + i * 7.5 }); p.renderOrder = 12 + z * 4; const ringG = K.neon(Array.from({ length: 33 }, (_, k) => V(Math.cos(k / 16 * P) * .74, Math.sin(k / 16 * P) * .74, 0)), cols[i], .022); ringG.u.k.value = 2.4; p.ring = ringG; ringG.renderOrder = p.renderOrder - .5; scene.add(p, ringG); ps.push(p); }
  const [a, b] = heads(L, [['6 NEW', PAPER], ['FACES.', GOLD]], 0, .92); a.position.set(0, 2.2, -.4); b.position.set(0, 1.3, .5); scene.add(a, b); const em = K.motes(L, 160, V(6, 9, 7), V(0, 0, 2), { size: .045, k: .7 }); scene.add(em);
  return { ...s, prepare: show(A, ph, (f) => ['faces', f - 960, 60]), update(t, k) {
    L.time.value = t / 24; const e = outExpo(t, 960, 970), b_ = beat(t); L.amb.value.set(.42, .38, .42); light(L, 0, -2.6, 3.4, 3.8, 4, '#ffd79a', 1.4); light(L, 1, 3, 1, 3, 3.4, PINK, .8 + b_ * .7); light(L, 2, 0, -1, 4, 3, '#ffe6c4', .9); light(L, 3, -3, -2.4, 2, 2.8, TEAL, .8);
    ph.position.set(0, mix(5, -.9, e), 0); ph.rotation.set(mix(1, 0, e), mix(2, mix(.25, -.25, lin(t, 966, 1020)), e), 0);
    ps.forEach((p, i) => { const q = back(t, p.at - 1, p.at + 9, 1.9); p.visible = p.ring.visible = t >= p.at - 1; p.position.set(mix(0, p.home.x, q), mix(0, p.home.y, q), mix(.2, p.home.z, q) + Math.sin(clamp(q) * P)); p.scale.setScalar(mix(.1, 1, q)); p.rotation.z = (1 - q) * (i % 2 ? -1 : 1); p.ring.position.set(p.position.x, p.position.y + .34, p.position.z - .25); p.ring.scale.setScalar(Math.max(.01, q)); p.u.tint.value.setScalar(1.05 + 1.4 * hit(t, p.at + 2, 3)); });
    word(a, t, 963, { step: .7 }); word(b, t, 970, { step: .7, dy: -1 }); a.u.sweep.value = b.u.sweep.value = mix(-4, 4, lin(t, 996, 1012)); camera.position.set(mix(-.5, .5, smooth(t, 960, 1020)), 0, mix(9.9, 9.1, lin(t, 960, 1020)) - lin(t, 1010, 1020) ** 3 * 5); camera.lookAt(0, 0, 0); camera.rotateZ(mix(.05, -.04, smooth(t, 960, 1020))); ps.forEach((p) => shake(camera, t, p.at + 1, .05, 3));
    Object.assign(k, { focus: camera.position.z - .8, aperture: .035, bloom: .5, streak: .32, vig: .5, shutter: .75, exposure: 1.08, flash: [1, .92, .8, lin(t, 1012, 1020) ** 2] });
  } };
}

/* 11 -- Your turn. */
async function end(A) {
  const s = stage(40), { scene, camera, L } = s, f = await K.painting(A, 'finale', L, { w: 21, disp: 3.6, seg: 200, glow: .5, wrap: .6, gloss: .3 }); f.position.set(-.55, 2.1, -6); scene.add(f); const cast = [];
  for (const [n, x, y, z, w] of [['kaala', -1.95, .2, -1.9, 3.7], ['coach', 1.95, 0, -1.7, 3.5], ['pandit', 1.08, -.38, -.5, 3.1], ['bhai', -.85, -.62, -.1, 3.4]]) { const p = await K.person(A, n, L, { w, disp: .7, breathe: .03, seg: 110 }); p.home = V(x, y, z); p.renderOrder = 10 + z; scene.add(p); cast.push(p); }
  const [a, b] = heads(L, [['TELL BHAI', PAPER], ['YOUR NAME.', GOLD]], -1, .86); a.position.set(0, -.92, 1.6); b.position.set(0, -1.7, 1.7); scene.add(a, b); const rn = K.rain(L, 1100, V(11, 13, 12), V(0, 1, 0), { k: 1.1 }), em = K.motes(L, 180, V(6, 9, 7), V(0, 0, 1.5), { size: .05, k: .7 }), bu = K.burst(L, 420, V(0, -1, 2), { force: 7, size: .045, base: V(7, 3, .7) }); bu.u.t0.value = 1035 / 24; scene.add(rn, em, bu);
  return { ...s, update(t, k) {
    L.time.value = t / 24; const d = lin(t, 1020, 1140), p = outExpo(t, 1020, 1046), b_ = beat(t), fl = hit(t, 1080, 2.5) * .7; L.amb.value.set(.32, .33, .42).multiplyScalar(1 + fl * 2); f.u.glow.value = .45 + b_ * .3; light(L, 0, .3, 4.4, .6, 4.2, '#ffc98a', 1.7); light(L, 1, -3.6, 1.2, 1.4, 3.2, PINK, 1.4 + b_ * .4); light(L, 2, 3.6, 1.4, 1.6, 3.2, '#39c4ff', 1.2); light(L, 3, 0, .2, 5.2, 4, '#ffdca6', 1.1);
    cast.forEach((c, i) => { const e = outExpo(t, 1022 + i * 3, 1040 + i * 3); c.position.set(c.home.x * mix(1.8, 1, e), c.home.y - (1 - e) * 1.4, c.home.z); c.u.tint.value.setScalar(mix(.05, 1, e)); }); word(a, t, 1033, { step: .5 }); word(b, t, 1038, { step: .5, dy: -1 }); a.u.sweep.value = b.u.sweep.value = mix(-4, 4, lin(t, 1066, 1088));
    camera.position.set(mix(-1, .15, p) + d * .15, mix(3, .1, p), mix(5, 10.6, p) - d * .9); camera.lookAt(mix(-.3, 0, p), mix(2.4, .05, p), -.5); camera.rotateZ(mix(-.12, 0, p)); shake(camera, t, 1035, .13, 5);
    Object.assign(k, { focus: camera.position.z - .1, aperture: .04, bloom: .58, streak: .36, vig: .5, exposure: 1.06, shutter: .7, flash: [1, .88, .72, hit(t, 1020, 3)], fade: 1 - smooth(t, 1131, 1139.5) });
  }, overlay(x, t) { const gr = x.createLinearGradient(0, 1380, 0, 1800); gr.addColorStop(0, 'rgba(5,3,9,0)'); gr.addColorStop(1, 'rgba(5,3,9,.96)'); x.globalAlpha = smooth(t, 1023, 1034); x.fillStyle = gr; x.fillRect(0, 1380, 1080, 540); x.globalAlpha = 1; const q = lin(t, 1048, 1056), f = 1 - lin(t, 1130, 1138), e = back(t, 1048, 1062, 1.6); if (q <= 0) return; x.save(); x.translate(540, 1612); x.scale(mix(.7, 1, e) * (1 + beat(t) * .02), mix(.7, 1, e) * (1 + beat(t) * .02)); x.globalAlpha = q * f; x.fillStyle = RED; x.beginPath(); x.roundRect(-400, -62, 800, 124, 62); x.fill(); x.restore(); text(x, 'cinemachine.vercel.app', 540, 1633, '700 62px SG', '#fff', { align: 'center', a: q * f }); text(x, 'CREATED BY PRATYUSH SINGH', 540, 1726, '400 32px JB', PAPER, { align: 'center', a: lin(t, 1060, 1070) * .9 * f, track: '5px', blur: 14 }); } };
}
export const SMAKE = [hook, drop, hall, chat, memory, ask, payoff, censor, factory, faces, end];
const FAST = [[0, 34, 1.6], [44, 58, 2.6], [58, 86, 3], [118, 180, 1.8], [180, 192, 1.8], [214, 234, 3], [276, 300, 2.8], [300, 330, 2.4], [345, 366, 2], [420, 470, 2], [480, 512, 2], [530, 570, 1.8], [780, 834, 2.4], [870, 890, 2.4], [904, 942, 2.4], [960, 1020, 2.2], [1020, 1050, 2.4]];
export const seffort = (f) => (FAST.find(([a, b]) => f >= a && f < b) || [0, 0, 1.1])[2];
