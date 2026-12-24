// The nine shots. Times are absolute film frames (24 a second), so cuts, hits and voices share one clock.
import * as THREE from 'three';
import * as K from './kit.js';
const { V, C, RED, GOLD, PINK, TEAL, PAPER, lin, mix, clamp, smooth, outExpo, inExpo, inOut, back, hit, wob, rnd, light, shake, text } = K;

export const CUT = [0, 72, 143, 215, 358, 465, 715, 769, 841, 948];
const P = Math.PI;
const stage = (fov) => { const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 16 / 9, .05, 200); return { scene, camera, L: K.lights() }; };
const flick = (t, s = 0) => .86 + .14 * Math.sin(t * 1.9 + s) * Math.sin(t * .73 + s * 2) - .1 * (Math.sin(t * 5.1 + s) > .93 ? 1 : 0);
const word = (g, t, at, o = {}) => g.items.forEach((m, i) => { // letters fly in from behind the lens and land one after another
  const a = at + i * (o.step ?? 1), k = outExpo(t, a, a + (o.dur ?? 11)), v = t >= a - .5;
  m.visible = v; m.position.set(m.home.x + (1 - k) * (o.dx ?? 0), m.home.y + (1 - k) * (o.dy ?? 1.2), m.home.z + (1 - k) * (o.dz ?? 7));
  m.rotation.set((1 - k) * (o.rx ?? -1.1), (1 - k) * (o.ry ?? .8) * (i % 2 ? 1 : -1), (1 - k) * .3 * (rnd(i) - .5));
});

/* 1 ── He looks at you. A question lights his face. */
async function hook(A) {
  const s = stage(26), { scene, camera, L } = s;
  const face = await K.painting(A, 'eyes-bhai', L, { w: 7.4, disp: 1.5, seg: 260, gloss: .55, wrap: .05, nk: 1.15 }); scene.add(face);
  const sm = K.smoke(L, 7, 4.4, { k: .16, sc: .8 }); sm.position.z = 1.5; const sm2 = K.smoke(L, 6, 4, { k: .16, sc: .55, seed: .4, rise: .1 }); sm2.position.set(-1, -.4, 2.6);
  const dust = K.motes(L, 90, V(7, 4, 4), V(0, 0, 2.6), { size: .05, k: .5 }); scene.add(sm, sm2, dust);
  const Q = 'Bhai mera naam yaad hai?', ty = (t) => Math.floor(lin(t, 12, 40) * Q.length + .001);
  const bub = K.label(1500, 300, () => {}, { w: 2.4, k: .8 }); let shown = -1; scene.add(bub);
  const draw = (n) => { if (n === shown) return; shown = n; const x = bub.ctx; x.clearRect(0, 0, 1500, 300); x.fillStyle = PAPER; x.beginPath(); x.roundRect(20, 20, 1460, 236, [84, 84, 16, 84]); x.fill(); x.fillStyle = '#1a1016'; x.font = '500 106px SG'; x.textAlign = 'left'; const w = x.measureText(Q).width; x.fillText(Q.slice(0, n), 750 - w / 2, 174); if (n < Q.length) { x.fillStyle = RED; x.fillRect(750 - w / 2 + x.measureText(Q.slice(0, n)).width + 8, 86, 9, 104); } bub.tex.needsUpdate = true; };
  return { ...s,
    update(t, k) {
      L.time.value = t / 24; draw(ty(t));
      const p = outExpo(t, 3, 17), push = lin(t, 0, 72);
      bub.position.set(mix(4.2, 1.14, p), mix(-2.2, -1.06, p) + wob(t / 24) * .03, 2.1); bub.rotation.set(.05, mix(-1.4, -.24, p) + wob(t / 24, 2) * .03, mix(.3, .02, p)); bub.u.alpha.value = lin(t, 2, 6) * (1 - lin(t, 64, 66));
      L.amb.value.set(.06, .05, .08);
      light(L, 0, mix(-4, .1, smooth(t, 0, 34)), 1.5, 2.8, 2.4, '#ffb06a', 2.3 * flick(t) * mix(.55, 1, smooth(t, 0, 20)));   // chai-stall bulb
      light(L, 1, 4.3, .4, .9, 1.7, PINK, 1.5 + .3 * wob(t / 9));
      light(L, 2, 1.1, -1.3, 2.3, 1.3, '#ffe9c4', 1.1 * p * (1 - lin(t, 64, 66)));                                                       // the question itself lights him
      light(L, 3, -2.6, -1, 1.5, 2, '#3a6cff', .9);
const z = smooth(t, 0, 72) * .5 + push * .5; camera.position.set(mix(.45, 1.35, z), mix(-.1, -.6, z), mix(7.7, 5.7, z)); camera.lookAt(mix(.8, 1.1, z), mix(-.3, -.6, z), .3); camera.rotateZ(mix(.035, -.012, z));
      Object.assign(k, { focus: camera.position.z - .8, aperture: .07, vig: .9, bloom: .5, streak: .12, ca: .02, exposure: 1.12, fade: (t < 66 ? 1 : 0) * lin(t, -8, 3) });
    },
    overlay(x, t) { text(x, '“Bhai, do you remember my name?”', 960, 1000, '500 44px SG', PAPER, { align: 'center', a: lin(t, 36, 44) * (t < 66 ? 1 : 0), blur: 18 }); },
  };
}

/* 2 ── The projector fires. Four pairs of eyes. */
async function eyes(A) {
  const a = stage(34), { scene, camera, L } = a;
  const m = await K.painting(A, 'machine', L, { w: 17, disp: 2.8, seg: 260, glow: .5, blur: 0 }); m.position.set(2.45, -.05, 0); scene.add(m);
  const lens = V(-2.1, .05, 1.0), bm = K.beam(L, 16, .1, 3.4, { k: .5 }); bm.position.copy(lens); bm.rotation.y = .95; bm.rotation.x = .02; scene.add(bm);
  const dust = K.motes(L, 260, V(9, 5, 8), V(1, 0, 3), { size: .035, k: 1.1 }), sm = K.smoke(L, 10, 6, { k: .16 }); sm.position.set(1, 0, 2); scene.add(dust, sm);
  const b = stage(30), sc2 = b.scene, cam2 = b.camera, L2 = b.L;
  const rows = [['bhai', RED, 1], ['pandit', GOLD, -1], ['kaala', TEAL, 1], ['coach', PINK, -1]], strips = [];
  const cy = { bhai: [.68, .4, 12.5], pandit: [.48, .575, 10], kaala: [.635, .6, 15], coach: [.575, .43, 12] };
  for (const [i, [n, col, dir]] of rows.entries()) {
    const g = new THREE.Group(), f = await K.painting(A, 'eyes-' + n, L2, { w: cy[n][2], disp: .8, seg: 200, gloss: .7, wrap: .1, nk: 1.2 }); f.u.win.value.set(.5, cy[n][1], .5, .625 / f.h); f.position.set(-(cy[n][0] - .5) * f.w, -(cy[n][1] - .5) * f.h, 0);
    const rail = (y) => { const r = K.neon([V(-4.6, y, .25), V(4.6, y, .25)], col, .017); r.u.k.value = 2.4; return r; };
    g.add(f, rail(.64), rail(-.64)); g.dir = dir; g.home = V(0, 2.02 - i * 1.345, 0); g.face = f; sc2.add(g); strips.push(g);
  }
  const sparks = K.motes(L2, 160, V(9, 6, 3), V(0, 0, 1.6), { size: .03, k: .7, vel: V(2, 0, 0) }); sc2.add(sparks);
  const T0 = [97, 106, 115, 124];
  const s = { get scene() { return s.now < 97 ? scene : sc2; }, get camera() { return s.now < 97 ? camera : cam2; }, now: 72,
    update(t, k) {
      if (s.now < 97) {
        L.time.value = t / 24; const go = smooth(t, 72, 80), p = lin(t, 80, 98) ** 3, q = smooth(t, 72, 97);
        const fl = go * (t < 84 ? (Math.sin(t * 4.3) > -.2 ? 1 : .35) : 1);
        L.amb.value.setScalar(.1 + .12 * fl); light(L, 0, -1.6, .2, 2.2, 1.7, '#ffd9a0', 1.7 * fl); light(L, 1, -5, 1.8, 2, 2.4, '#ff8a3a', 1.6); light(L, 2, 2.5, .3, 2.5, 2, '#ffe6bd', 1.8 * fl); light(L, 3, -4, -1, 2, 1.3, RED, 1.2);
        bm.u.k.value = .55 * fl;
        camera.position.set(mix(-5.0, lens.x + 1.5, q * .4 + p * .6), mix(1.2, lens.y + .02, q), mix(8.0, 1.75, q * .3 + p * .7)); camera.lookAt(mix(-3.4, lens.x + .1, q), mix(.2, lens.y, q), .6); camera.rotateZ(mix(-.16, .05, q));
        Object.assign(k, { focus: camera.position.distanceTo(lens), aperture: .06, bloom: .8 + p * 2, streak: .8 + p * 2, exposure: 1 + p * 1.2, vig: .8, flash: [1, .9, .74, p * p], shutter: .7 });
      } else {
        L2.time.value = t / 24; L2.amb.value.setScalar(.1); const part = inExpo(t, 133, 143);
        const sw = ((t - 97) * .52) % 12 - 5;
        light(L2, 0, sw, 1, 2.4, 2.6, '#ffe0b4', 1.35); light(L2, 1, -4.6, -1.6, 1.4, 2.6, PINK, 1.1); light(L2, 2, 4.8, 1.4, 1.4, 2.6, '#39b8ff', 1.1); light(L2, 3, 0, 0, -3 + part * 8, 3, '#fff0cf', part * 14);
        strips.forEach((g, i) => { const e = outExpo(t, T0[i], T0[i] + 10), d = lin(t, T0[i], 143); g.visible = t >= T0[i] - .5;
          g.position.set(g.dir * ((1 - e) * 13 + mix(.35, -.35, d)), g.home.y + (i < 2 ? 1 : -1) * part * 4.6, (1 - e) * 2.5 + part * 2); g.rotation.set(0, g.dir * (1 - e) * -.7, 0); g.face.u.tint.value.setScalar(1 + 1.6 * hit(t, T0[i] + 3, 3)); });
        cam2.position.set(mix(-.5, .4, lin(t, 97, 143)), 0, mix(9.7, 8.9, lin(t, 97, 140)) - part * 1.5); cam2.lookAt(0, 0, 0); cam2.rotateZ(mix(-.05, .03, lin(t, 97, 143)));
        T0.forEach((x) => shake(cam2, t, x + 4, .07, 3));
        Object.assign(k, { focus: cam2.position.z - .1, aperture: .035, bloom: .55, streak: .35, vig: .6, shutter: .85, exposure: 1.1, flash: [1, .92, .78, Math.max(hit(t, 97, 1.6) * .9, part * part)] });
      }
    } };
  return s;
}

/* 3 ── The title, in the rain. */
async function title(A) {
  const s = stage(36), { scene, camera, L } = s;
  const art = await K.painting(A, 'hero', L, { w: 19.5, disp: 4, seg: 320, glow: .3, gloss: .25, wrap: .5, nk: .8 }); art.position.set(-.55, .45, -4); scene.add(art);
  const cine = K.letters('CINE', L, { size: 2.0, depth: .34, face: PAPER, glow: .42 }), mach = K.letters('MACHINE', L, { size: 2.0, depth: .34, face: GOLD, glow: .42 });
  cine.position.set(-4.85, .22, 0); mach.position.set(-4.85, -1.78, 0); const g = new THREE.Group(); g.add(cine, mach); g.rotation.y = .16; scene.add(g);
  const hin = K.label(1500, 330, (x) => { x.font = '400 220px Yatra'; x.textBaseline = 'middle'; for (const [b, a] of [[60, .8], [24, .9]]) { x.shadowColor = '#ff7a1a'; x.shadowBlur = b; x.globalAlpha = a; x.fillStyle = GOLD; x.fillText('बोलती तस्वीरें', 60, 180); } x.shadowBlur = 0; x.globalAlpha = 1; x.fillStyle = '#ffd98a'; x.fillText('बोलती तस्वीरें', 60, 180); }, { w: 4.6, k: 1.15 });
  hin.position.set(-2.62, 2.78, .1); g.add(hin); g.children.forEach((c) => (c.renderOrder = 20)); [cine, mach].forEach((q) => q.items.forEach((m) => (m.renderOrder = 20)));
  const rn = K.rain(L, 1500, V(22, 13, 15), V(0, 1, 1), { k: 1.15 }), near = K.rain(L, 90, V(9, 8, 3), V(0, 0, 5.4), { k: .6, wid: .02, len: .9 });
  const em = K.motes(L, 160, V(14, 8, 8), V(0, 0, 2), { size: .05, k: .6 }), bur = K.burst(L, 420, V(-2.3, -.6, .7), { force: 7, size: .05, base: V(7, 3, .7) }); bur.u.t0.value = 146 / 24; scene.add(rn, near, em, bur);
  return { ...s,
    update(t, k) {
      L.time.value = t / 24; const fl = Math.max(hit(t, 143, 3), .9 * hit(t, 149, 2), .75 * hit(t, 186, 2.2)), dr = lin(t, 143, 215), pull = outExpo(t, 143, 170);
      L.amb.value.set(.42, .46, .62).multiplyScalar(.75 + fl * 1.6);
      light(L, 0, -5.4, 2.6, 4, 4.5, '#ffb060', 2.2); light(L, 1, 5.4, 3.4, 1.2, 4.4, '#ffcf8f', 2.4 * flick(t)); light(L, 2, -2.6, -.6, -1.2, 3.2, PINK, 2.6 + wob(t / 6)); light(L, 3, 2, 8, 5, 9, '#a9c8ff', fl * 4.5);
      word(cine, t, 142, { step: .6 }); word(mach, t, 146, { step: .7, dy: -1.2 });
      for (const q of [cine, mach]) { q.u.sweep.value = mix(-9, 6, lin(t, 166, 196)); }
      const n = t < 160 ? 0 : t < 172 ? (Math.sin(t * 5.7) > .1 ? 1 : .12) : 1; hin.u.alpha.value = n; hin.u.k.value = 1.1 + 1.0 * hit(t, 172, 4);
      camera.position.set(mix(3.6, .35, pull) + dr * .55, mix(1.9, .35, pull) - dr * .1, mix(3.2, 11.9, pull) - dr * 1.0); camera.lookAt(mix(3.4, .15, pull), mix(1.2, .2, pull), -1); camera.rotateZ(mix(.14, 0, pull) + .012 * wob(t / 20)); shake(camera, t, 144, .16, 5); shake(camera, t, 150, .14, 5);
      Object.assign(k, { focus: camera.position.z + .1, aperture: .055, bloom: .6, streak: .38 + fl * .5, vig: .62, exposure: 1.05, shutter: .7, flash: [1, .93, .8, hit(t, 143, 2.2)], ca: .014 + .05 * hit(t, 144, 5) });
    },
    overlay(x, t) { const a = lin(t, 176, 188), e = outExpo(t, 176, 200); text(x, 'THE TALKIES THAT TALK BACK', 176, 986, '400 42px JB', PAPER, { track: mix(26, 9, e) + 'px', a, blur: 14 }); },
  };
}

/* 4 ── The hall. Every painting steps out of its frame and speaks. */
async function hall(A) {
  const s = stage(40), { scene, camera, L } = s; L.fog.value.set(.012, .009, .022, .035);
  const cast = [['coach', 'COACH SIMRAN', 'कोच सिमरन', '#ffb21a', 215], ['pandit', 'PANDIT JI', 'पंडित जी', '#ff7a1a', 250], ['kaala', 'CAPTAIN KAALA', 'कप्तान काला', '#22c8ea', 286], ['bhai', 'RAGHU BHAI', 'रघु भाई', '#ff2a22', 336]];
  const gap = 5.3, st = [];
  for (const [i, [n, en, hi, col, at]] of cast.entries()) {
    const g = new THREE.Group(); g.position.set(i * gap, 2.62, i % 2 ? -.5 : 0); g.rotation.y = i % 2 ? .1 : -.1;
    const bg = await K.painting(A, n, L, { map: n + '-bg.jpg', w: 4.0, disp: 0, seg: 2, blur: 1.2, wrap: .8, nk: .15, glow: .35 }); bg.position.z = -.95; bg.scale.setScalar(1.18); bg.u.win.value.set(.5, .5, .424, .424); bg.u.edge.value = .002;
    const w = 3.4, h = w * 1.356, me = await K.person(A, n, L, { w: 3.62, disp: .8, breathe: .028 }); me.position.set(0, -.06, .32); me.renderOrder = 5;
    const fr = new THREE.Group(), T = .13, D = 1.25; for (const [x, y, a, b] of [[0, h / 2 + T / 2, w + 2 * T, T], [0, -h / 2 - T / 2, w + 2 * T, T], [-w / 2 - T / 2, 0, T, h], [w / 2 + T / 2, 0, T, h]]) { const q = K.box(L, a, b, D, '#20151a', .9); q.position.set(x, y, -.4); fr.add(q); }
    const r = .12, tube = K.neon([V(-w / 2 - r, -h / 2 - r, .27), V(w / 2 + r, -h / 2 - r, .27), V(w / 2 + r, h / 2 + r, .27), V(-w / 2 - r, h / 2 + r, .27), V(-w / 2 - r, -h / 2 - r, .27)], col, .024);
    const nm = K.letters(en, L, { size: .86, depth: .36, face: i === 3 ? PAPER : col, side: i === 3 ? RED : '#7a1410', center: true, glow: .3 }); nm.position.set(i * gap, .05, 1.35); nm.items.forEach((m) => (m.renderOrder = 10));
    g.add(bg, fr, me, tube); scene.add(g, nm); st.push({ g, bg, me, tube, nm, col, at, hi });
  }
  const wall = K.box(L, 60, 14, .2, '#1b1220', .1); wall.position.set(8, 5, -2.4); scene.add(wall);
  const floor = K.wetFloor(L, 70, { k: .95 }); floor.position.x = 10; scene.add(floor);
  const rn = K.rain(L, 1300, V(20, 9, 9), V(0, 4, 2), { k: .9, vel: V(-1, -15, 0) }), em = K.motes(L, 240, V(16, 6, 7), V(0, 2.6, 2.2), { size: .045, k: .7 }), sm = K.smoke(L, 34, 5, { k: .07, sc: 1.6, rise: .02 }); sm.position.set(11, 1.6, 1.1); scene.add(rn, em, sm);
  const bolt = K.neon([...Array.from({ length: 60 }, (_, i) => V(12.7 + Math.sin(i * .21) * .55 + (rnd(i * 3.1) - .5) * .2 + (rnd(Math.floor(i / 6) * 1.7) - .5) * .7, 9.4 - i * .155, -2))], '#c9e4ff', .02); scene.add(bolt);
  const legs = [[215, 244], [250, 279], [286, 326], [334, 358]];
  const pose = (i, t) => { const [a, b] = legs[i], u = clamp((t - a) / (b - a), -.4, 1.5), x = i * gap, d = i % 2 ? -1 : 1; return [x + d * mix(1.9, .7, u), mix(1.25, 1.75, u), mix(8.3, 7.4, u), x + d * .12, mix(2.0, 2.1, u), mix(.05, -.02, u) * d]; };
  return { ...s, floor,
    update(t, k) {
      L.time.value = t / 24;
      const w = [inOut(t, 240, 254), inOut(t, 276, 290), inOut(t, 323, 339)], p = [0, 1, 2, 3].map((i) => pose(i, t)); let q = p[0]; w.forEach((e, i) => { q = q.map((v, j) => mix(v, p[i + 1][j], e)); });
      const mv = w.reduce((m, e) => m + e * (1 - e) * 4, 0), dive = lin(t, 338, 359) ** 2.6;
      camera.position.set(q[0], q[1] + mv * .25, q[2] + mv * 1.1); let tx = q[3], ty = q[4];
      camera.position.lerp(V(3 * gap - .12, 3.55, 1.7), dive); tx = mix(tx, 3 * gap - .1, dive); ty = mix(ty, 3.6, dive); camera.lookAt(tx, ty, 0); camera.rotateZ(q[5] - mv * .1);
      const ks = t >= 286 ? Math.max(hit(t, 286, 2.4), .85 * hit(t, 291, 2), .5 * hit(t, 297, 4)) : 0;
      const x = camera.position.x, near = Math.round(clamp(x / gap, 0, 3)), on = st.map((o) => Math.max(0, outExpo(t, o.at, o.at + 7)) * (o.at + 60 > t ? 1 : 1));
      L.amb.value.set(.12, .1, .17).multiplyScalar(1 + ks * 3.4);
      const c = st[near], f = on[near] * flick(t, near);
      light(L, 0, near * gap - 2.4, 5, 3.6, 3.2, '#ffe2b8', 2.7 * f); light(L, 1, near * gap + 2.6, 2.4, 1.4, 1.9, c.col, 1.5 * f); light(L, 2, near * gap, 1.4, 3.9, 2.6, '#ffe9cf', 1.25 * f); light(L, 3, 12.4, 7, 2.6, 8, '#bcd8ff', ks * 3.2 + .02);
      bolt.u.k.value = ks * 22; bolt.visible = ks > .05;
      st.forEach((o, i) => { const v = on[i], fl = t < o.at + 5 ? (Math.sin(t * 6.1) > 0 ? 1 : .2) : 1; o.tube.u.k.value = .55 + 2.4 * v * fl; o.bg.u.tint.value.setScalar(.6 + .8 * v); o.me.u.tint.value.setScalar(i === near ? 1 : 1.5); o.bg.u.glow.value = .1 + .7 * v;
        const e = back(t, o.at - 2, o.at + 12, 1.4); o.me.position.z = mix(-.35, .42, e); o.me.scale.setScalar(mix(.9, 1.0, e)); o.me.position.y = mix(-.3, -.06, e);
        if (i < 3) word(o.nm, t, o.at + 2, { step: .55, dz: 3.4, dy: 2.4, rx: 1.4, ry: 0, dur: 10 }); else o.nm.visible = false; o.nm.u.sweep.value = i * gap + mix(-5, 6, lin(t, o.at + 12, o.at + 30)); });
      rn.u.ctr.value.set(x, 4, 2.4); em.u.ctr.value.set(x, 2.6, 2.4);
      if (t >= 286) shake(camera, t, 286, .2, 6);
      Object.assign(k, { focus: camera.position.distanceTo(V(near * gap, camera.position.y, .5)), aperture: .06, bloom: .6, streak: .42 + ks * .4, vig: .7, exposure: 1.12 + ks * .5, shutter: .75 + mv * .2, flash: [.8, .9, 1, Math.min(.7, hit(t, 286, 1.3) * .75) + hit(t, 215, 2) * .7], fade: 1, ca: .014 + mv * .03 });
      if (t < 286) k.flash = [1, .92, .8, hit(t, 215, 2) * .7];
    },
    overlay(x, t) {
      for (const [a, b, q] of [[217, 243, '“Chal oye!”'], [252, 279, '“Aaiye aaiye, beta!”'], [288, 325, '“Aboard the Jalpari…”']]) { const o = lin(t, a, a + 4) * (1 - lin(t, b - 4, b)); if (o > 0) text(x, q, 960, 1030, '500 50px SG', PAPER, { align: 'center', a: o, blur: 20 }); }
    },
  };
}

/* 5 ── His words lift off the glass and find their way to Bhai. */
async function memory(A) {
  const s = stage(34), { scene, camera, L } = s; L.fog.value.set(.02, .008, .016, .02);
  const bg = await K.painting(A, 'scene-bhai', L, { w: 26, disp: 0, seg: 2, blur: 4.2, glow: .5, nk: 0, wrap: 1 }); bg.position.set(-2, 1.5, -8); bg.u.tint.value.setScalar(.55); scene.add(bg);
  const bhai = await K.person(A, 'bhai', L, { w: 4.6, disp: 1, breathe: .03 }); bhai.position.set(2.35, -.55, -1.5); scene.add(bhai);
  const phr = await (await fetch(A + 'ui/phrases.json')).json(), W = 5.4;
  const scr = await K.painting(A, 'ui', L, { map: 'ui/screen-1.png', flat: true, w: W, gloss: .3, wrap: 1 }); scr.u.glow.value = .12; const slab = new THREE.Group(); const back_ = K.box(L, W + .06, scr.h + .06, .12, '#3a0f14', 1, .15); back_.position.z = -.07; slab.add(back_, scr); slab.position.set(-2.1, .1, 0); slab.rotation.set(-.03, .42, .015); scene.add(slab);
  const rim = K.neon([V(-W / 2, -scr.h / 2, 0), V(W / 2, -scr.h / 2, 0), V(W / 2, scr.h / 2, 0), V(-W / 2, scr.h / 2, 0), V(-W / 2, -scr.h / 2, 0)], RED, .016); rim.u.k.value = 1.8; slab.add(rim);
  const N = [['mera naam Arjun hai', 'Name is Arjun', 385, V(.75, 1.72, .5), .06], ['Pune se aaya hoon', 'Lives in Pune', 401, V(3.75, .85, .1), -.07], ['Kal mera pehla interview hai', 'Has an interview tomorrow', 417, V(2.5, -.95, .9), .035]].map(([src, en, at, to, rz]) => {
    const [x, y, w, h] = phr[src][0], loc = V((x + w / 2 - .5) * W, (.5 - y - h / 2) * scr.h, .02);
    const hl = K.label(64, 16, (c) => { c.fillStyle = '#ffb21a'; c.beginPath(); c.roundRect(0, 0, 64, 16, 3); c.fill(); }, { w: w * W + .06, k: 1 }); hl.position.copy(loc); slab.add(hl); Object.assign(hl.material, { blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, depthWrite: false }); hl.material.fragmentShader = hl.material.fragmentShader.replace('gl_FragColor = vec4(mist(o, wp), c.a);', 'gl_FragColor = vec4(mix(vec3(1.), c.rgb * 1.25, c.a), 1.);'); // a highlighter pen: the words stay readable
    const fs = 86, tw = en.length * 47 + 190, note = K.label(tw, 190, (c, a, b) => { c.fillStyle = '#ffeea8'; c.beginPath(); c.roundRect(8, 8, a - 16, b - 16, 22); c.fill(); c.strokeStyle = RED; c.lineWidth = 6; c.setLineDash([16, 11]); c.beginPath(); c.roundRect(20, 20, a - 40, b - 40, 14); c.stroke(); c.setLineDash([]); c.fillStyle = RED; c.font = `500 ${fs}px SG`; c.fillText('✎', 46, 124); c.fillStyle = '#1c1016'; c.font = `500 ${fs * .92}px SG`; c.fillText(en, 134, 124); }, { L, lit: .55, w: tw / 345 }); note.renderOrder = 30; scene.add(note);
    return { hl, note, at, to, loc, rz, from: V(), w0: (w * W) / (tw / 345) };
  });
  const he = K.letters('HE', L, { size: .98, depth: .3, face: PAPER, glow: .4 }), re = K.letters('REMEMBERS.', L, { size: .98, depth: .3, face: GOLD, glow: .4 }); he.position.set(-1.9, -2.28, 1.5); re.position.set(-1.9 + he.width + .24, -2.28, 1.5); [he, re].forEach((q) => q.items.forEach((m) => (m.renderOrder = 35))); scene.add(he, re);
  const em = K.motes(L, 260, V(12, 7, 8), V(0, 0, 1), { size: .045, k: .5, vel: V(.35, .2, 0) }), sm = K.smoke(L, 16, 8, { k: .1 }); sm.position.set(1, 0, -.9); scene.add(em, sm);
  return { ...s,
    update(t, k) {
      L.time.value = t / 24; const d = lin(t, 358, 465), pull = inOut(t, 372, 432), kick = outExpo(t, 358, 372), all = smooth(t, 384, 440);
      L.amb.value.setScalar(.11); light(L, 0, -.6, 2.6, 3.4, 3, '#ffc27a', 1.6 + all); light(L, 1, 5.2, 1.6, .2, 2.7, PINK, 1.9 * all + .2); light(L, 2, -3.6, -1, 2.4, 2.4, RED, 1.5); light(L, 3, 1.6, .4, 1.8, 1.9, '#ffe9a6', 1.1 * all * (1 + .4 * hit(t, 439, 5)));
      slab.updateMatrixWorld();
      N.forEach((n, i) => { const g = lin(t, n.at - 13, n.at - 6), e = inOut(t, n.at, n.at + 24), arr = hit(t, n.at + 22, 4); n.hl.u.alpha.value = g * (.95 - .35 * e); n.hl.scale.setScalar(1 + .1 * hit(t, n.at - 8, 4));
        n.from.copy(n.loc).applyMatrix4(slab.matrixWorld); const m = V(mix(n.from.x, n.to.x, .45), Math.max(n.from.y, n.to.y) + .7 - i * .5, 3.0 - i * .3), a = n.from.clone().lerp(m, e), b = m.lerp(n.to, e); n.note.position.copy(a.lerp(b, e)); n.note.position.y += wob(t / 24, i) * .035;
        n.note.visible = t >= n.at; n.note.scale.setScalar(mix(n.w0, 1, smooth(t, n.at, n.at + 12)) * (1 + .12 * arr)); n.note.rotation.set((1 - e) * e * 3.2, mix(.42, -.1, e) + Math.sin(e * P) * 1.1, n.rz * e + Math.sin(e * P) * (i % 2 ? .5 : -.5)); n.note.u.curl.value = Math.sin(e * P) * .28; n.note.u.alpha.value = lin(t, n.at, n.at + 3); });
      word(he, t, 438, { step: 1, dz: 6 }); word(re, t, 440, { step: .55, dz: 6, dy: -1 }); re.u.sweep.value = he.u.sweep.value = mix(-3, 7, lin(t, 449, 465));
      const m = N[0].loc.clone().applyMatrix4(slab.matrixWorld), x0 = mix(-.5, .75, smooth(t, 352, 396));
      const cx = m.x + x0, cy = m.y - .02; camera.position.set(mix(cx + .35, .75 - d * .25, pull), mix(cy + .05, .28, pull), mix(mix(5.5, 2.55, kick), 9.7 - d * .5, pull)); camera.lookAt(mix(cx - .15, .72, pull), mix(cy, -.12, pull), 0); camera.rotateZ(mix(-.07, .0, pull)); shake(camera, t, 441, .09, 5);
      Object.assign(k, { focus: camera.position.distanceTo(V(mix(cx, 1.6, pull), mix(cy, 0, pull), mix(.1, -.6, pull))), aperture: mix(.022, .05, pull), bloom: .48, streak: .28, vig: .72, exposure: 1.08, flash: [1, .3, .15, hit(t, 358, 3) * .6], shutter: mix(.3, .7, pull) });
    } };
}

/* 6 ── The room goes quiet. He answers. */
const SAY = [['Arre', 0], ['Arjun,', .58], ['tera', 2.21], ['naam', 2.64], ['aur', 3.38], ['tera', 3.64], ['kal ka', 4.14], ['interview,', 4.62], ['dono', 5.52], ['mere', 6.06], ['dimaag', 6.4], ['mein', 6.94], ['chhap', 7.2], ['gaye hain.', 7.5]];
export const BHAI_AT = 487;
async function payoff(A) {
  const s = stage(30), { scene, camera, L } = s, n = 232;
  const m = await K.painting(A, 'scene-bhai', L, { w: 16, disp: 2.4, seg: 320, glow: .12, gloss: .06, wrap: 1, nk: .42 }); scene.add(m);
  const frames = new Map(); const ld = new THREE.TextureLoader();
  // His loop plays in slow motion: eyes down while the room goes quiet, up as he says the name, and on you until the end.
  const at = (f) => (f < 490 ? mix(29, 41, lin(f, 465, 490)) : f < 508 ? mix(41, 57, lin(f, 490, 508)) : mix(57, 146, lin(f, 508, 715)));
  const load = async (i) => { if (!frames.has(i)) { const x = await ld.loadAsync(`${A}seq/${String(i + 1).padStart(4, '0')}.jpg`); x.colorSpace = THREE.SRGBColorSpace; frames.set(i, x); } return frames.get(i); };
  s.prepare = async (f) => { const x = at(f), i = Math.floor(x); m.u.map.value = await load(i); m.u.map2.value = await load(i + 1); m.u.mx.value = x - i; for (const [k, v] of frames) if (k < i) { v.dispose(); frames.delete(k); } };
  m.u.map2 = { value: null }; m.u.mx = { value: 0 };
  m.material.fragmentShader = m.material.fragmentShader.replace('uniform sampler2D map, nrm;', 'uniform sampler2D map, map2, nrm, dep; uniform float mx;').replace('vec4 c = texture2D(map, u, blur);', 'float far = (1. - smoothstep(.42, .6, texture2D(dep, u).r)) * 1.9; vec4 c = mix(texture2D(map, u, far), texture2D(map2, u, far), mx);');
  const sm = K.smoke(L, 9, 6, { k: .1, sc: .7, rise: .09 }); sm.position.set(-1.6, .2, 3); const sm2 = K.smoke(L, 6, 4, { k: .11, sc: .5, seed: .6, rise: .12 }); sm2.position.set(1.2, -.8, 5.2);
  const rn = K.rain(L, 700, V(16, 9, 6), V(3, 0, 4), { k: .75, vel: V(-1.6, -14, 0) }), em = K.motes(L, 130, V(9, 5, 5), V(-1, 0, 4.5), { size: .055, k: .55, vel: V(.05, .16, 0) }); scene.add(sm, sm2, rn, em);
  const T = (sec) => BHAI_AT + sec * 24;
  return { ...s, prepare: s.prepare,
    update(t, k) {
      L.time.value = t / 24; const d = lin(t, 465, 715), e = smooth(t, 465, 700), v = env(t), aj = hit(t, T(.58), 14), ch = hit(t, T(7.2), 9);
      L.amb.value.set(.62, .6, .7).multiplyScalar(mix(.8, .62, e)); light(L, 0, -3.9, 2.7, 3.3, 3.2, '#ffb765', 1.0 * flick(t * .5) + .3 * v + aj * .3 + ch * .8); light(L, 1, -1, .6, 4.4, 2.4, '#ffd9a8', .45 * e + .3 * v); light(L, 2, 4.6, 0, 2.6, 3, PINK, .5); light(L, 3, 1.5, 2.6, 1.8, 2, '#4a7dff', .5);
      camera.position.set(mix(1.5, -1.05, e), mix(.35, 1.4, e), mix(13.4, 6.7, e * .7 + d * .3)); camera.lookAt(mix(-.1, -1.05, e), mix(-.05, 1.48, e), .4); camera.rotateZ(mix(-.02, .012, e) + .004 * wob(t / 24)); shake(camera, t, T(7.2), .025, 7);
      Object.assign(k, { focus: camera.position.z - .9, aperture: .055, bloom: .42, streak: .2 + ch * .25, vig: mix(.6, .95, e), exposure: 1.02, bars: .1215 * outExpo(t, 465, 480), flash: [0, 0, 0, 1 - lin(t, 464, 470)], shutter: .5, grain: .045 });
    },
    overlay(x, t) {
      const a = 1 - lin(t, T(8.45), T(8.9)); if (t < BHAI_AT - 2 || a <= 0) return;
      const c = [[0, 2], [2, 8], [8, 12], [12, 14]].map(([p, q]) => SAY.slice(p, q)), n = t < T(2.1) ? 0 : t < T(5.42) ? 1 : t < T(7.1) ? 2 : 3, words = c[n], px0 = n % 3 ? 74 : 108, font = `700 ${px0}px SG`;
      x.font = font; const sp = px0 * .28, ws = words.map(([w]) => x.measureText(w).width), tot = ws.reduce((p, q) => p + q, 0) + sp * (words.length - 1); let px = 960 - tot / 2;
      words.forEach(([w, at], i) => { const on = lin(t, T(at) - 1, T(at) + 2), big = n % 3 === 0 && i === (n ? 0 : 1), z = mix(.8, 1, back(t, T(at) - 1, T(at) + 7, 2.6)); x.save(); x.translate(px + ws[i] / 2, 888); x.scale(z, z); text(x, w, 0, 0, font, big ? GOLD : '#fff', { align: 'center', a: a * on, blur: big ? 40 : 22, shadow: big ? 'rgba(255,130,10,.9)' : 'rgba(0,0,0,.95)' }); x.restore(); px += ws[i] + sp; });
      const en = ['Arre… Arjun!', 'Your name, and your interview tomorrow…', '…both of them are', 'printed in my mind.'][n], at = T([.5, 2.3, 5.5, 7.2][n]); text(x, en, 960, 1016, '500 42px SG', 'rgba(246,234,208,.9)', { align: 'center', a: a * lin(t, at, at + 4) });
    },
  };
}
let ENV = null; export const setEnv = (e) => { ENV = e; };
const env = (t) => { if (!ENV) return 0; const i = clamp(t - BHAI_AT, 0, ENV.length - 1.01), a = Math.floor(i); return t < BHAI_AT ? 0 : mix(ENV[a], ENV[a + 1] ?? 0, i - a); };

/* 7 ── The verdict lands. */
async function censor(A) {
  const s = stage(36), { scene, camera, L } = s, HIT = 742;
  const j = await K.painting(A, 'judges', L, { w: 19, disp: 2.4, seg: 200, glow: .2, gloss: .3, blur: .8 }); j.position.set(-1.9, .3, -5); scene.add(j);
  const desk = K.box(L, 18, .2, 8, '#3a1a12', 1.1); desk.position.set(0, -2.45, .6); scene.add(desk);
  const cert = await K.painting(A, 'ui', L, { map: 'ui/cert.png', flat: true, w: 4.5, wrap: .55, gloss: .1 }); const cg = new THREE.Group(), bk = K.box(L, 4.5, cert.h, .05, '#d9c79a', .1); bk.position.z = -.03; cg.add(bk, cert); scene.add(cg);
  const st = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(.98, .1, 14, 64)), U = K.letters('U', L, { size: 1.25, depth: .16, face: '#ff2a2a', side: '#7c0a10', center: true, glow: .35 }); ring.material = U.items[0].material; ring.frustumCulled = false; U.position.y = -.55; st.add(ring, U); st.traverse((o) => (o.renderOrder = 30)); scene.add(st);
  const ink = K.burst(L, 360, V(1.05, -.95, .55), { force: 5.4, size: .075, base: V(.75, .03, .04), ink: 1, flat: .75, grav: 2.4 }); ink.u.t0.value = HIT / 24; const pap = K.burst(L, 160, V(1.05, -.95, .6), { force: 7, size: .04, base: V(4, 2.4, 1) }); pap.u.t0.value = HIT / 24; scene.add(ink, pap);
  const l1 = K.letters('PUT ANY LINE', L, { size: .84, depth: .26, face: PAPER, glow: .4 }), l2 = K.letters('ON TRIAL.', L, { size: .84, depth: .26, face: GOLD, glow: .4 }); l1.position.set(-4.75, .2, 0); l2.position.set(-4.75, -.76, 0); const tg = new THREE.Group(); tg.add(l1, l2); tg.rotation.y = .14; scene.add(tg);
  const em = K.motes(L, 180, V(12, 7, 7), V(0, 0, 2), { size: .04, k: .7 }), bm = K.beam(L, 14, .1, 3, { k: .7 }); bm.position.set(-.8, 3.9, -4.6); bm.rotation.set(.34, .12, 0); scene.add(em, bm);
  return { ...s,
    update(t, k) {
      L.time.value = t / 24; const f = outExpo(t, 716, 735), d = lin(t, 715, 769), z = inExpo(t, HIT - 8, HIT), H = hit(t, HIT, 6), out = inExpo(t, 762, 769);
      L.amb.value.set(.2, .15, .2); light(L, 0, 2.6, 4, 3.6, 3.4, '#ffe3b6', 1.25 + H * .5); light(L, 1, -5, 1.4, 2.6, 3, GOLD, 1.7); light(L, 2, 4.4, -1.4, 1.6, 2.6, RED, .25 + H * 1.0); light(L, 3, -2.4, 2.4, -1.4, 3.4, '#ffb868', 3.2);
      cg.position.set(2.35, mix(6.5, .12, f), mix(3.5, 0, f)); cg.rotation.set(mix(-2.6, -.1, f) + H * .05, mix(1.8, -.2, f), mix(1.1, -.055, f) - H * .02);
      st.visible = t > HIT - 8.5; st.position.set(1.05, -.95, mix(7.5, .34, z) + .1 * Math.max(0, hit(t, HIT, 2) * 0)); st.rotation.set(0, 0, mix(.7, -.2, z)); st.scale.setScalar(mix(1.7, 1, z));
      word(l1, t, 722, { step: .5, dz: 5 }); word(l2, t, 729, { step: .5, dz: 5, dy: -1 }); l1.u.sweep.value = l2.u.sweep.value = mix(-8, 2, lin(t, 746, 764));
      camera.position.set(mix(1.6, .1, smooth(t, 715, 769)), mix(1.2, .1, f), mix(10.4, 9.3, d)); camera.lookAt(mix(.2, -.2, d), -.02, 0); camera.rotateZ(mix(.07, -.012, f)); shake(camera, t, HIT, .24, 4.5); camera.position.x += out * 5; 
      Object.assign(k, { focus: camera.position.z - .2, aperture: .06, bloom: .5, streak: .32, vig: .72, shutter: .8, exposure: 1.06, ca: .014 + H * .05, flash: [0, 0, 0, 1 - lin(t, 714, 718)] });
    },
    overlay(x, t) { text(x, 'AI CENSOR BOARD', 200, 318, '400 42px JB', TEAL, { track: '9px', a: lin(t, 726, 734) * (1 - lin(t, 763, 768)), blur: 14 }); },
  };
}

/* 8 ── One line in, a character out. Then six more. */
async function factory(A) {
  const s = stage(38), { scene, camera, L } = s;
  const f = await K.painting(A, 'factory', L, { w: 18, disp: 2.2, seg: 300, glow: .12, wrap: .6, gloss: .25 }); f.position.z = -3; scene.add(f);
  const po = await K.painting(A, 'ui', L, { map: 'ui/forged-poster.png', flat: true, w: 2.7, wrap: .8, gloss: .5 }); po.position.set(-.1, .72, -1.45); po.rotation.z = -.02; scene.add(po);
  po.material.fragmentShader = po.material.fragmentShader.replace('if (a < .02) discard;', `vec2 bq = vec2(u.x, u.y * 5.); float row = floor(bq.y), dirn = mod(row, 2.) < .5 ? u.x : 1. - u.x; float edgeN = texture2D(nz, vec2(u.x * .7, u.y * 6.)).r; float rv = paint * 5.6 - (4. - row) - dirn; a *= smoothstep(-.02, .1, rv + (edgeN - .5) * .5); if (a < .02) discard;`).replace('uniform sampler2D map, nrm;', 'uniform sampler2D map, nrm, nz; uniform float paint;'); po.u.nz = { value: K.noiseTex() }; po.u.paint = { value: 0 };
  const spl = K.burst(L, 170, V(-.1, .7, -1.2), { force: 5.5, size: .06, base: V(.05, .3, .5), ink: 1, flat: .6, grav: 2 }), sp2 = K.burst(L, 130, V(-.1, .7, -1.1), { force: 6.5, size: .05, base: V(1.1, .3, .04), ink: 1, flat: .5, grav: 2 }); spl.u.t0.value = 796 / 24; sp2.u.t0.value = 800 / 24; scene.add(spl, sp2);
  const names = ['asan', 'noor', 'moni', 'bhairon', 'paati', 'dsouza'], cols = [GOLD, PINK, TEAL, '#ff7a1a', '#7fd84a', '#5aa2ff'], fan = [];
  for (const [i, n] of names.entries()) {
    const g = new THREE.Group(), bg = await K.painting(A, n, L, { map: n + '-bg.jpg', w: 1.95, disp: 0, seg: 2, blur: 1, nk: .2, wrap: .8, glow: .4 }), me = await K.person(A, n, L, { w: 2.08, disp: .42, seg: 90 }); bg.position.z = -.3; bg.renderOrder = 8 ; me.renderOrder = 9; me.position.set(0, .06, .12);
    const w = 1.95 / 2 + .03, h = bg.h / 2 + .03, tb = K.neon([V(-w, -h, -.28), V(w, -h, -.28), V(w, h, -.28), V(-w, h, -.28), V(-w, -h, -.28)], cols[i], .018); tb.u.k.value = 2; g.add(bg, me, tb); scene.add(g); fan.push(g);
  }
  const em = K.motes(L, 180, V(13, 7, 6), V(0, 0, 1), { size: .045, k: .7 }); scene.add(em);
  const S1 = 812, idea = 'a Goan grandma who runs a haunted heritage-walk tour';
  return { ...s,
    update(t, k) {
      L.time.value = t / 24; const d = lin(t, 769, 841), a = outExpo(t, 769, 784), w = inOut(t, S1 - 4, S1 + 12), pn = lin(t, 793, 808);
      L.amb.value.setScalar(mix(.3, .1, w)); light(L, 0, -2.4, 3.4, .8, 4, '#ffd79a', mix(1.1, .45, w) * flick(t)); light(L, 1, 3.4, 3.2, 1, 4, '#ffb765', mix(1, .4, w)); light(L, 2, 0, 1.4, 6, 4.4, '#ffe6c4', 1.7 * w); light(L, 3, 5.5, .5, 3, 3, PINK, 1.6 * w);
      po.u.paint.value = pn; po.visible = pn > 0;
      fan.forEach((g, i) => { const at = S1 + i * 1.7, e = back(t, at, at + 13, 1.3), c = i - 2.5, dr = (t - S1) / 24; g.visible = t >= at; g.position.set(c * 1.98 * mix(.3, 1, e), mix(-5, .1 - Math.abs(c) * .05, e), 2.2 - Math.abs(c) * .28 + (i % 2) * .25); g.rotation.set(mix(-1, 0, e), -c * .13 + Math.sin(dr * 2 + i) * .02, mix(c * .5, -c * .035, e)); });
      camera.position.set(mix(mix(2.4, .5, a) - d * .4, .35 - (d - .6) * 1.4, w), mix(.55, .15, w), mix(mix(9.4, 6.4, a) - lin(t, 769, 810) * .7, 12.7 - lin(t, S1, 841) * .8, w)); camera.lookAt(mix(-.1, 0, w), mix(.25, -.12, w), mix(-2.6, 0, w)); camera.rotateZ(mix(.05, -.01, a) + Math.sin(w * P) * .09); camera.position.x += (1 - outExpo(t, 769, 777)) * -5; shake(camera, t, 797, .05, 4);
      Object.assign(k, { focus: mix(camera.position.z + 2.5, camera.position.z - 2.0, w), aperture: .07, bloom: .5, streak: .3, vig: .7, shutter: .8, exposure: 1.04, ca: .014 + Math.sin(w * P) * .03 });
    },
    overlay(x, t) {
      const o = lin(t, 770, 775) * (1 - lin(t, S1 - 5, S1)); if (o > 0) { x.save(); x.globalAlpha = o; x.fillStyle = 'rgba(8,5,12,.9)'; x.strokeStyle = GOLD; x.lineWidth = 3; x.beginPath(); x.roundRect(150, 872, 1620, 116, 26); x.fill(); x.stroke(); x.restore(); const n = Math.floor(lin(t, 773, 792) * idea.length); text(x, 'One line in', 196, 945, '700 44px SG', GOLD, { a: o }); text(x, idea.slice(0, n) + (n < idea.length ? '|' : ''), 456, 945, '500 44px SG', PAPER, { a: o }); }
      const q = lin(t, 822, 829); if (q > 0) text(x, 'AND SIX NEW FACES', 960, 1000, '400 74px Anton', PAPER, { align: 'center', a: q, blur: 26, track: mix(20, 4, outExpo(t, 822, 836)) + 'px' });
    },
  };
}

/* 9 ── Outside the theatre. They are waiting. */
async function end(A) {
  const s = stage(36), { scene, camera, L } = s, HIT = 858;
  const f = await K.painting(A, 'finale', L, { w: 25, disp: 4.5, seg: 320, glow: .5, wrap: .6, gloss: .3 }); f.position.set(-.9, 1.6, -7); scene.add(f);
  const cast = []; for (const [n, x, y, z, w] of [['kaala', -5.5, -.45, -2.6, 5.4], ['coach', 5.3, -.75, -2.2, 5.0], ['pandit', 2.85, -.8, -1.0, 4.8], ['bhai', -2.6, -.75, -.6, 5.0]]) { const p = await K.person(A, n, L, { w, disp: .8, breathe: .03 }); p.home = V(x, y, z); p.renderOrder = 10 + z; scene.add(p); cast.push(p); }
  const l1 = K.letters('TALK TO THEM.', L, { size: 1.18, depth: .36, face: GOLD, center: true, glow: .5 }); l1.position.set(0, -1.7, 1.9); l1.items.forEach((m) => (m.renderOrder = 30)); scene.add(l1);
  const rn = K.rain(L, 1500, V(20, 12, 12), V(0, 1, 0), { k: 1.1 }), nr = K.rain(L, 80, V(8, 7, 3), V(0, 0, 5.5), { k: .55, wid: .02, len: .9 }), em = K.motes(L, 200, V(14, 8, 7), V(0, 0, 1.5), { size: .05, k: .7 }), bu = K.burst(L, 420, V(0, -1.9, 2.3), { force: 7, size: .045, base: V(7, 3, .7) }); bu.u.t0.value = HIT / 24; scene.add(rn, nr, em, bu);
  return { ...s,
    update(t, k) {
      L.time.value = t / 24; const d = lin(t, 841, 948), p = outExpo(t, 841, 872), on = t < 853 ? (Math.sin(t * 5.3) > .2 ? 1 : .25) : 1, H = hit(t, HIT, 6), fl = hit(t, 900, 2.5) * .7;
      L.amb.value.set(.3, .32, .42).multiplyScalar(1 + fl * 2); f.u.glow.value = .5 * on + H * .4;
      light(L, 0, .5, 4.4, -.6, 4.2, '#ffc98a', 1.8 * on); light(L, 1, -5.6, 1.2, .6, 3.4, PINK, 1.6); light(L, 2, 5.6, 1.4, .8, 3.4, '#39c4ff', 1.4); light(L, 3, 0, -.6, 5.2, 4, '#ffdca6', 1.0 + H * 1.3);
      cast.forEach((c, i) => { const e = outExpo(t, 843 + (3 - i) * 0 + i * 2.5, 862 + i * 2.5); c.position.set(c.home.x * mix(1.5, 1, e), c.home.y - (1 - e) * 1.2, c.home.z - (1 - e) * 2.5); c.u.tint.value.setScalar(mix(.05, 1, e)); });
      word(l1, t, HIT - 4, { step: .5, dz: 6 }); l1.u.sweep.value = mix(-7, 8, lin(t, 880, 906));
      camera.position.set(mix(-1.8, .25, p) + d * .35, mix(4.0, .15, p) + d * .15, mix(6, 11.6, p) - d * 1.1); camera.lookAt(mix(-.6, 0, p), mix(2.8, .22, p), -1); camera.rotateZ(mix(-.1, 0, p)); shake(camera, t, HIT, .15, 5);
      Object.assign(k, { focus: camera.position.z + .2, aperture: .05, bloom: .58, streak: .38 + H * .4, vig: .7, exposure: 1.05, shutter: .7, flash: [1, .86, .7, hit(t, 841, 2.5) * .8], fade: 1 - smooth(t, 934, 947), ca: .013 + H * .04 });
    },
    overlay(x, t) { const f = 1 - lin(t, 934, 945), a = lin(t, 861, 870); text(x, 'cinemachine.vercel.app', 960, 988, '700 64px SG', '#fff', { align: 'center', a: a * f, blur: 26, track: mix(8, 0, outExpo(t, 861, 880)) + 'px' }); text(x, 'CREATED BY PRATYUSH SINGH', 960, 1042, '400 29px JB', PAPER, { align: 'center', a: lin(t, 872, 882) * .95 * f, track: '7px', blur: 12 }); },
  };
}

export const MAKE = [hook, eyes, title, hall, memory, payoff, censor, factory, end];

/** How hard a frame needs to work: fast moves get more sub-frames, so blur is a smear and never a row of ghosts. */
const FAST = [[76, 90, 2], [90, 97, 3], [97, 136, 2], [136, 143, 3], [143, 162, 2.6], [215, 228, 1.6], [240, 256, 3], [276, 300, 3], [322, 342, 3], [350, 358, 2.4], [358, 372, 2], [372, 446, 1.7], [446, 465, 1.2], [465, 715, 1], [715, 748, 2.4], [762, 769, 3], [769, 780, 2.4], [806, 832, 2.4], [841, 874, 2.2]];
export const effort = (f) => (FAST.find(([a, b]) => f >= a && f < b) || [0, 0, 1])[2];
