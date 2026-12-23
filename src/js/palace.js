// The Picture Palace: the room behind the film.
// - dust drifting through the projector beam (a small canvas, paused when hidden or when motion is paused)
// - the room's glow follows the section on screen, and in the Booth, the character you're talking to
// - the top bar turns solid once you leave the hero, and marks the section you're in

const SECTIONS = [
  // [selector, glow, second glow]
  ['.hero', '#ff4a1c', '#ffb21a'],
  ['#now-showing', '#ff2e88', '#ffb21a'],
  ['#booth', null, '#1fe0cf'],          // null: the active character's colour
  ['.interval', '#e8261b', '#ffb21a'],
  ['#machine', '#1fe0cf', '#ff2e88'],
  ['#factory', '#ffb21a', '#e8261b'],
  ['.manifesto', '#e8261b', '#ffb21a'],
  ['#credits', '#ff2e88', '#1fe0cf'],
];

export function initPalace() {
  const root = document.documentElement;
  let palace = document.querySelector('.palace');
  if (!palace) {
    palace = document.createElement('div');
    palace.className = 'palace'; palace.setAttribute('aria-hidden', 'true');
    palace.innerHTML = '<div class="palace-beam"></div><canvas class="palace-dust"></canvas>';
    document.body.prepend(palace);
  }
  dust(palace.querySelector('.palace-dust'));

  // ---- glow that follows the reel ----
  const screen = document.querySelector('.screen');
  const charColour = () => (screen && getComputedStyle(screen).getPropertyValue('--c').trim()) || '#e8261b';
  let current = null;
  const apply = () => {
    if (!current) return;
    const [, a, b] = current;
    root.style.setProperty('--amb', a || charColour());
    root.style.setProperty('--amb2', b);
  };
  const entries = SECTIONS.map((s) => [document.querySelector(s[0]), s]).filter(([el]) => el);
  const io = new IntersectionObserver((list) => {
    for (const e of list) if (e.isIntersecting) { current = entries.find(([el]) => el === e.target)?.[1]; apply(); spy(e.target); }
  }, { rootMargin: '-48% 0px -48% 0px' });
  entries.forEach(([el]) => io.observe(el));
  if (screen) new MutationObserver(() => { if (current?.[0] === '#booth') apply(); }).observe(screen, { attributes: true, attributeFilter: ['style'] });

  // ---- top bar: solid after the hero, current section marked ----
  const bar = document.querySelector('.topbar');
  const links = [...document.querySelectorAll('.topbar nav a')];
  const onScroll = () => bar?.classList.toggle('is-scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function spy(section) {
    const id = section.closest('[id]')?.id;
    const target = { 'now-showing': 'now-showing', booth: 'booth', machine: 'machine', factory: 'factory', credits: 'finale' }[id];
    links.forEach((a) => (a.getAttribute('href') === `#${target}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }
}

/** Dust motes caught in the beam: few, slow, warm. */
function dust(canvas) {
  if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  let w = 0, h = 0, motes = [];
  const size = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(70, (w * h) / 22000));
    motes = Array.from({ length: n }, () => mote(true));
  };
  // spawn inside the beam: a cone from the top centre
  const mote = (anywhere) => {
    const y = anywhere ? Math.random() * h : h + 10;
    const spread = 0.08 + (y / h) * 0.2;
    return { x: w / 2 + (Math.random() - 0.5) * 2 * spread * w, y, r: 0.4 + Math.random() * 1.4, vx: (Math.random() - 0.5) * 0.12, vy: -(0.05 + Math.random() * 0.18), t: Math.random() * 6.28 };
  };
  size(); addEventListener('resize', size);
  let last = 0, raf = 0;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (now - last < 33) return; // ~30fps is plenty for dust
    last = now;
    if (document.documentElement.classList.contains('motion-paused')) return;
    ctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.t += 0.02; m.x += m.vx + Math.sin(m.t) * 0.08; m.y += m.vy;
      if (m.y < -10) Object.assign(m, mote(false));
      const beam = 1 - Math.min(1, Math.abs(m.x - w / 2) / (w * (0.1 + (m.y / h) * 0.22)));
      const a = Math.max(0, beam) * (0.35 + 0.35 * Math.sin(m.t * 1.7)) * (1 - m.y / h * 0.6);
      if (a <= 0.01) continue;
      ctx.fillStyle = `rgba(255,236,200,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.283); ctx.fill();
    }
  };
  const run = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(frame); };
  document.addEventListener('visibilitychange', run); run();
}
