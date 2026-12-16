// Projectionist's timecode: the page is a feature film. Scrolling runs the clock (HH:MM:SS:FF at 24 fps)
// and the corner tag names the reel you are in. Purely decorative, so it is aria-hidden.
const RUNTIME = 2 * 3600 + 34 * 60; // a proper Bombay feature: 2h 34m

const REELS = [
  ['.hero', 'Opening titles'],
  ['#now-showing', 'Now showing'],
  ['#booth', 'Live booth'],
  ['.interval', 'Interval'],
  ['#machine', 'The machine'],
  ['#factory', 'Character factory'],
  ['.manifesto', 'Heart · mind · soul'],
  ['#credits', 'End credits'],
];

const pad = (n) => String(Math.floor(n)).padStart(2, '0');

export function timecode() {
  const el = document.createElement('div');
  el.className = 'timecode';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<span class="tc-rec"></span><span class="tc-reel"></span><span class="tc-time"></span>';
  document.body.append(el);
  const reel = el.querySelector('.tc-reel'), time = el.querySelector('.tc-time');
  const marks = REELS.map(([s, name]) => [document.querySelector(s), name]).filter(([n]) => n);
  let raf = 0, last = '';

  const update = () => {
    raf = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    const t = (max > 0 ? scrollY / max : 0) * RUNTIME;
    time.textContent = `${pad(t / 3600)}:${pad((t / 60) % 60)}:${pad(t % 60)}:${pad((t * 24) % 24)}`;
    let i = 0;
    marks.forEach(([n], k) => { if (n.getBoundingClientRect().top < innerHeight * 0.45) i = k; });
    const label = `Reel ${i + 1}/${marks.length} · ${marks[i][1]}`;
    if (label !== last) { reel.textContent = label; last = label; }
    el.classList.toggle('is-on', scrollY > innerHeight * 0.6);
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  addEventListener('resize', update);
  update();
}
