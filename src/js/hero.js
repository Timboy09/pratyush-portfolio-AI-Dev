// Hero: procedural Bombay skyline, canvas rain, pointer parallax, motion pause control.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
export const motion = { paused: reduce.matches };

// Seeded RNG so the skyline is identical on every visit (it's art direction, not noise).
function rng(seed) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function skyline(svg) {
  const W = 1600, H = 460, r = rng(42);
  const NS = 'http://www.w3.org/2000/svg';
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const far = [], near = [], windows = [];
  // far layer: hazy towers
  for (let x = -20; x < W; ) {
    const w = 40 + r() * 70, h = 140 + r() * 220;
    far.push(`M${x},${H}V${H - h}h${w}V${H}Z`);
    x += w + r() * 6;
  }
  // near layer with a few landmarks: a dome (Haji Ali / VT), an art-deco stepped tower, a minaret
  const landmarks = { 260: 'dome', 720: 'deco', 1180: 'minaret' };
  for (let x = -20; x < W; ) {
    const lm = Object.entries(landmarks).find(([lx]) => Math.abs(x - lx) < 40);
    if (lm) {
      const [, kind] = lm;
      delete landmarks[lm[0]];
      if (kind === 'dome') { near.push(`M${x},${H}V${H - 120}h20v-18a70,70 0 0 1 140,0v18h20V${H}Z M${x + 88},${H - 210}v-20h4v20Z`); x += 180; }
      if (kind === 'deco') { near.push(`M${x},${H}V${H - 190}h20v-40h20v-40h40v40h20v40h20V${H}Z M${x + 58},${H - 270}v-50h4v50Z`); x += 140; }
      if (kind === 'minaret') { near.push(`M${x},${H}V${H - 230}h6v-14h-4l8-16 8 16h-4v14h6V${H}Z`); x += 30; }
      continue;
    }
    const w = 30 + r() * 90, h = 60 + r() * 150;
    near.push(`M${x},${H}V${H - h}h${w}V${H}Z`);
    for (let wy = H - h + 10; wy < H - 14; wy += 14) {
      for (let wx = x + 6; wx < x + w - 8; wx += 11) {
        if (r() < 0.16) windows.push(`<rect x="${wx.toFixed(0)}" y="${wy}" width="5" height="7" />`);
      }
    }
    x += w + r() * 4;
  }
  svg.innerHTML = `
    <defs><linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a0f33"/><stop offset="1" stop-color="#14091a"/></linearGradient></defs>
    <path d="${far.join('')}" fill="url(#haze)"/>
    <path d="${near.join('')}" fill="#07050b"/>
    <g fill="#ffb21a" opacity=".85">${windows.join('')}</g>
    <rect x="0" y="${H - 6}" width="${W}" height="6" fill="#07050b"/>`;
  svg.setAttribute('xmlns', NS);
}

export function rain(canvas) {
  const ctx = canvas.getContext('2d');
  let drops = [], w = 0, h = 0, raf = 0, visible = true;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const resize = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(260, (w * h) / 6000));
    drops = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, l: 8 + Math.random() * 18, v: 9 + Math.random() * 10, a: .12 + Math.random() * .3 }));
    draw(false);
  };
  const draw = (step = true) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    for (const d of drops) {
      if (step) { d.y += d.v; d.x -= d.v * 0.22; if (d.y > h) { d.y = -d.l; d.x = Math.random() * (w + 100); } }
      ctx.strokeStyle = `rgba(255,236,220,${d.a})`;
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * .22, d.y + d.l); ctx.stroke();
    }
  };
  const loop = () => { draw(); raf = requestAnimationFrame(loop); };
  const sync = () => { cancelAnimationFrame(raf); if (!motion.paused && visible) loop(); };
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(canvas);
  resize();
  return { sync };
}

export function parallax(root) {
  const layers = root.querySelectorAll('[data-depth]');
  layers.forEach((el) => el.style.setProperty('--d', el.dataset.depth));
  root.addEventListener('pointermove', (e) => {
    if (motion.paused || e.pointerType !== 'mouse') return;
    const r = root.getBoundingClientRect();
    root.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    root.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  });
}

export function motionToggle(button, onChange) {
  const apply = () => {
    document.documentElement.classList.toggle('motion-paused', motion.paused);
    button.innerHTML = `<i aria-hidden="true">${motion.paused ? '▶' : '❚❚'}</i> <span>${motion.paused ? 'Play motion' : 'Pause motion'}</span>`;
    button.setAttribute('aria-label', motion.paused ? 'Play motion' : 'Pause motion');
    onChange?.();
  };
  button.addEventListener('click', () => { motion.paused = !motion.paused; apply(); });
  reduce.addEventListener('change', () => { motion.paused = reduce.matches; apply(); });
  apply();
}
