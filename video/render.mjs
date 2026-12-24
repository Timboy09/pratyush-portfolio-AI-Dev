// Renders the film frame by frame in headless Chrome and pipes it to FFmpeg.
//   node render.mjs still 180 300 --h 540 --samples 6 --out dir     single frames, for checking
//   node render.mjs film --h 1080 --samples 8 --out film.mp4        the whole film (add --from / --to for a part)
//   add --film story for the vertical cut
import { build } from 'esbuild';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { spawn, execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url), { chromium } = require('playwright');
const [mode, ...rest] = process.argv.slice(2), opt = {}, nums = [];
for (let i = 0; i < rest.length; i++) rest[i].startsWith('--') ? (opt[rest[i].slice(2)] = rest[++i]) : nums.push(+rest[i]);
const H = +(opt.h || 1080), LONG = Math.round(H * 16 / 9), STORY = opt.film === 'story', SIZE = STORY ? { width: H, height: LONG } : { width: LONG, height: H }, N = +(opt.samples || 14), ASSETS = path.resolve(opt.assets || path.join(ROOT, 'assets'));
if (ASSETS === path.join(ROOT, 'assets') && !fs.existsSync(ASSETS + '/seq/0001.jpg')) { fs.mkdirSync(ASSETS + '/seq', { recursive: true }); execSync(`ffmpeg -v error -i "${ROOT}/../public/loops/bhai-hd.mp4" -q:v 2 "${ASSETS}/seq/%04d.jpg"`); } // Bhai's loop as single frames
await build({ entryPoints: [ROOT + '/src/main.js'], bundle: true, format: 'esm', outfile: ROOT + '/dist/main.js', logLevel: 'warning' });
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/assets/') ? path.join(ASSETS, u.slice(8)) : path.join(ROOT, u === '/' ? 'index.html' : u);
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((r) => srv.listen(0, r));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async () => { const p = await browser.newPage({ viewport: SIZE }); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|fallback/.test(m.text()) && console.log('page:', m.text().slice(0, 900))); p.on('pageerror', (e) => console.log('pageerror:', e.message)); await p.goto(`http://localhost:${srv.address().port}/?h=${H}&film=${opt.film || ''}`); return p; };
const grab = async (p, f, type) => { const ok = await p.evaluate(([f, n]) => window.renderFrame(f, n), [f, N]); if (ok !== 'ok') console.log(f, ok); return Buffer.from(await p.evaluate((t) => document.querySelector('canvas').toDataURL(t, .97).split(',')[1], type), 'base64'); };
if (mode === 'still') {
  fs.mkdirSync(opt.out || 'stills', { recursive: true }); const p = await open();
  for (const f of nums) { const t = Date.now(); fs.writeFileSync(`${opt.out || 'stills'}/${String(f).padStart(4, '0')}.png`, await grab(p, f, 'image/png')); console.log(f, `${((Date.now() - t) / 1000).toFixed(1)}s`); }
} else {
  const a = +(opt.from || 0), b = +(opt.to || (STORY ? 1140 : 948)), out = path.resolve(opt.out || 'film.mp4');
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '24', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', opt.crf || '15', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const p = await open(), t0 = Date.now();
  for (let f = a; f < b; f++) { const j = await grab(p, f, 'image/jpeg'); if (!ff.stdin.write(j)) await new Promise((r) => ff.stdin.once('drain', r)); if ((f - a) % 12 === 0) console.log(`${f}/${b} ${((Date.now() - t0) / 1000 / (f - a + 1)).toFixed(2)}s/frame`); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log('wrote', out);
}
await browser.close(); srv.close();
