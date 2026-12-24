// Records the real app on a phone-sized screen, one film frame at a time, for the vertical cut.
// Timers, CSS animations and video are all stepped by hand, so motion is smooth however slow this machine is.
// Every /api call is answered from the recorded conversation: no quota, no cost.
//   npx vite preview --port 4173      then      node video/capture/phone.cjs OUTDIR [clip...]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const FX = require('../fixtures/arjun.json'), OUT = path.resolve(process.argv[2]), ONLY = process.argv.slice(3), URL_ = process.env.SITE || 'http://localhost:4173/';
const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), lin = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));

async function open(b, url = URL_) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true }), p = await c.newPage();
  await p.clock.install({ time: new Date('2026-12-24T20:00:00') });
  await p.addInitScript((FX) => {
    sessionStorage.setItem('cm-leader', '1'); let chat = 0, mem = 0; const real = window.fetch, J = (o) => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } }), after = (ms) => new Promise((r) => setTimeout(r, ms));
    window.fetch = async (u, o) => { u = String(u.url || u);
      if (u.includes('/api/chat')) { const words = FX.turns[window.__turn ?? chat++].reply.split(/(?<=\s)/), pace = window.__pace || 55; await after(window.__think || 700);
        return new Response(new ReadableStream({ async start(k) { for (const w of words) { k.enqueue(new TextEncoder().encode(w)); await after(pace); } k.close(); } }), { headers: { 'content-type': 'text/plain' } }); }
      if (u.includes('/api/memory')) { await after(200); return J({ facts: FX.turns[mem++].facts }); }
      if (u.includes('/api/judge')) return J(FX.judge); if (u.includes('/api/forge')) { await after(900); return J(FX.forge); }
      if (u.includes('/api/')) return new Promise(() => {}); return real(u, o); };
    let now = 0; const seen = new WeakMap(); // step CSS animations and video with the same clock
    window.__step = async (ms) => { now += ms; for (const a of document.getAnimations()) { if (a.timeline !== document.timeline || (a.currentTime !== null && typeof a.currentTime !== 'number')) continue; // leave scroll-driven ones alone
        if (!seen.has(a)) { seen.set(a, a.currentTime || 0); a.pause(); } const t = seen.get(a) + ms; seen.set(a, t); const end = a.effect?.getComputedTiming().endTime ?? Infinity; if (t >= end) a.finish(); else a.currentTime = t; }
      await Promise.all([...document.querySelectorAll('video')].map((v) => { const q = v.getBoundingClientRect(); if (!v.duration || q.bottom < 0 || q.top > innerHeight || !q.width) return; if (!v.paused) v.pause(); return new Promise((r) => { v.addEventListener('seeked', r, { once: true }); v.currentTime = (now / 1000) % (v.duration - .05); }); })); };
    window.__tap = (x, y, k) => { let d = document.getElementById('__tap'); if (!d) { d = document.createElement('div'); d.id = '__tap'; d.style.cssText = 'position:fixed;z-index:99999;width:56px;height:56px;margin:-28px;border-radius:50%;background:rgba(255,255,255,.38);border:2px solid rgba(255,255,255,.9);pointer-events:none'; document.body.append(d); } d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.opacity = k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; d.style.transform = `scale(${1.5 - .7 * Math.sin(k * Math.PI)})`; };
  }, FX);
  await p.goto(url, { waitUntil: 'load' });
  await p.addStyleTag({ content: '#tm-ttft,.toast{display:none!important}#chips{display:none!important}html{scroll-behavior:auto!important}::-webkit-scrollbar{display:none}' });
  await p.clock.runFor(1200); await p.waitForTimeout(500); await p.clock.pauseAt(new Date('2026-12-24T20:02:00')); return p; // from here, time moves only when we say so
}
const y = (p, q, block = 0) => p.evaluate(([q, b]) => { const r = document.querySelector(q).getBoundingClientRect(); return scrollY + r.top - b; }, [q, block]);
const mid = (p, q) => p.evaluate((q) => { const l = document.querySelectorAll(q), r = l[l.length - 1].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, q);
const to = (p, v) => p.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), v);
async function roll(p, name, n, act) { // one clip
  const d = path.join(OUT, name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
  let was = 0;
  for (let f = 0; f < n; f++) { await act?.(f); await p.clock.runFor(42); await p.evaluate(() => window.__step(41.667)); let j = await p.screenshot({ type: 'jpeg', quality: 90 }); if (j.length < was * .6) j = await p.screenshot({ type: 'jpeg', quality: 90 }); /* caught the page mid-jump: look again */ was = j.length; fs.writeFileSync(`${d}/${String(f).padStart(4, '0')}.jpg`, j); }
  console.log(name, n);
}
const typing = (p, sel, text, a, b) => { let was = -1; return async (f) => { const k = Math.round(lin(f, a, b) * text.length); if (k !== was && f >= a) { was = k; await p.evaluate(([s, v]) => { const e = document.querySelector(s); e.value = v; e.scrollLeft = 1e5; e.dispatchEvent(new Event('input', { bubbles: true })); }, [sel, text.slice(0, k)]); } }; };
const tap = async (p, sel, f, at) => { if (f < at - 4 || f > at + 6) return; const [x, q] = await mid(p, sel); await p.evaluate(([x, q, k]) => window.__tap(x, q, k), [x, q, (f - at + 4) / 10]); if (f === at) await p.evaluate((s) => { const l = document.querySelectorAll(s); l[l.length - 1].click(); }, sel); };

const CLIPS = {
  async home(b) { const p = await open(b), a = await y(p, '#poster-track', 100); await roll(p, 'home', 150, async (f) => { await to(p, a * ease(lin(f, 26, 66))); await p.evaluate((k) => { const t = document.querySelector('.poster-rail'), m = [t, ...t.querySelectorAll('*')].find((e) => e.scrollWidth > e.clientWidth + 40); if (m) { m.style.scrollSnapType = 'none'; m.scrollLeft = k * (m.scrollWidth - m.clientWidth); } }, ease(lin(f, 72, 142))); }); },
  async chat(b) {
    const p = await open(b); await p.evaluate(() => document.querySelector('.poster-cta[data-id="bhai"]').click()); await p.clock.runFor(1500); await p.waitForTimeout(300); const s = await y(p, '.screen', 74); await to(p, s);
    let t = typing(p, '#msg', FX.turns[0].user, 6, 50); await p.evaluate(() => { window.__think = 420; window.__pace = 60; });
    await roll(p, 'chat', 150, async (f) => { await to(p, s); await t(f); await tap(p, '#send', f, 55); });
    const m = await y(p, '.memory', 250); await roll(p, 'memory', 60, async (f) => to(p, s + (m - s) * ease(lin(f, 2, 20))));
    await to(p, s); t = typing(p, '#msg', FX.turns[1].user, 4, 36); await p.evaluate(() => { window.__think = 4000; window.__pace = 60; });
    await roll(p, 'ask', 76, async (f) => { await to(p, s); await t(f); await tap(p, '#send', f, 42); });
    await p.clock.runFor(9000); await p.waitForTimeout(300); await to(p, s); await roll(p, 'answer', 16, async (f) => { await to(p, s); await tap(p, '#log .msg--char .tool[data-act="scene"]', f, 9); });
    await roll(p, 'cinema', 44);
    await p.evaluate(() => document.querySelector('.cinema-close').click()); await p.clock.runFor(800); await to(p, s); await roll(p, 'judge', 26, async (f) => { await to(p, s); await tap(p, '#log .msg--char .tool[data-act="judge"]', f, 14); });
  },
  async factory(b) { const p = await open(b); await p.addStyleTag({ content: '.gen-poster ~ * dl, .gen-poster ~ dl, #forge-out .label, #forge-out .tr, #forge-out .hk, #forge-out .bs, #forge-out .vc, #forge-out h4{display:none!important}' }); // the recording kept only the poster, name and first line
    const a = await y(p, '#factory', 0) + 40; await to(p, a); await p.clock.runFor(800); const t = typing(p, '#idea', FX.forge.idea, 4, 40); let g = null;
    await roll(p, 'factory', 110, async (f) => { await t(f); await tap(p, '#forge button', f, 46); if (f > 60 && g === null) g = await p.evaluate(() => { const e = document.querySelector('.gen-poster'); return e ? scrollY + e.getBoundingClientRect().top - 170 : null; }); if (g !== null) { act.at ??= f; await to(p, a + (g - a) * ease(lin(f, act.at + 2, act.at + 16))); } }); },
  async faces(b) { const p = await open(b, URL_ + 'new-faces/'); for (let v = 0; v < 9000; v += 700) { await to(p, v); await p.clock.runFor(400); } await to(p, 2300); await roll(p, 'faces', 60, (f) => to(p, 2300 + 5600 * ease(lin(f, 0, 58)))); },
};
const act = {};
(async () => { const b = await chromium.launch(); for (const k of ONLY.length ? ONLY : Object.keys(CLIPS)) await CLIPS[k](b); await b.close(); })().catch((e) => { console.error(e); process.exit(1); });
