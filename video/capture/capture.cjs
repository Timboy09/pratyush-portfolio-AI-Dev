// Real product UI at 3x, replaying a recorded conversation. Every /api call is intercepted: no quota, no cost.
//   npm run build && npx vite preview --port 4173   (repo root)
//   node video/capture/capture.cjs [outDir]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const FX = require('../fixtures/arjun.json');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '../public/ui'));
const URL_ = process.env.SITE || 'http://localhost:4173/';
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3 });
  await ctx.addInitScript(() => sessionStorage.setItem('cm-leader', '1'));
  const page = await ctx.newPage();
  let chat = 0, mem = 0;
  const json = (o) => ({ contentType: 'application/json', body: JSON.stringify(o) });
  await page.route('**/api/**', (r) => {
    const u = r.request().url();
    if (u.includes('/chat')) return r.fulfill({ contentType: 'text/plain', body: FX.turns[chat++].reply });
    if (u.includes('/memory')) return r.fulfill(json({ facts: FX.turns[mem++].facts }));
    if (u.includes('/judge')) return r.fulfill(json(FX.judge));
    if (u.includes('/forge')) return r.fulfill(json(FX.forge));
    return r.abort();
  });
  await page.goto(URL_, { waitUntil: 'load' });
  // a replay has no real latency, so its "first token" badge would be a lie
  await page.addStyleTag({ content: '#tm-ttft,.cert-close,.topbar,.toast{visibility:hidden!important}' });
  await page.waitForTimeout(700);
  await page.click('.poster-cta[data-id="bhai"]');
  await page.waitForTimeout(700);
  const shot = (sel, name, last) => { const l = page.locator(sel); return (last ? l.last() : l.first()).screenshot({ path: `${OUT}/${name}.png` }); };
  const say = async (i) => {
    await page.fill('#msg', FX.turns[i].user);
    await page.click('#send');
    await page.waitForFunction((k) => document.querySelectorAll('#log .msg--char:not(.msg--typing)').length >= k, i + 2);
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelector('.booth-grid').scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(400);
    await shot('.screen', `screen-${i + 1}`);
    // where each phrase sits on the capture (0-1), so it can lift off the glass
    if (!i) fs.writeFileSync(`${OUT}/phrases.json`, JSON.stringify(await page.evaluate(() => {
      const box = document.querySelector('.screen').getBoundingClientRect(), p = [...document.querySelectorAll('#log .msg--user p, #log .msg--user')].pop();
      const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n, out = {};
      while ((n = w.nextNode())) for (const t of ['mera naam Arjun hai', 'Pune se aaya hoon', 'Kal mera pehla interview hai']) {
        const k = n.data.indexOf(t); if (k < 0) continue;
        const r = document.createRange(); r.setStart(n, k); r.setEnd(n, k + t.length);
        out[t] = [...r.getClientRects()].map((b) => [(b.x - box.x) / box.width, (b.y - box.y) / box.height, b.width / box.width, b.height / box.height]);
      }
      return out;
    })));
  };
  await say(0); await shot('.memory', 'memory');
  await say(1); await shot('#log .msg--user', 'ask', true);
  await page.locator('#log .msg--char .tool[data-act="judge"]').last().click();
  await page.waitForSelector('#cert[open]'); await page.waitForTimeout(1200);
  await shot('#cert', 'cert');
  await page.keyboard.press('Escape');
  await page.fill('#idea', FX.forge.idea); await page.click('#forge button');
  await page.waitForSelector('.gen-poster'); await page.waitForTimeout(1200);
  await shot('.gen-poster', 'forged-poster');
  await browser.close();
  console.log('captured to', OUT);
})().catch((e) => { console.error(e.message); process.exit(1); });
