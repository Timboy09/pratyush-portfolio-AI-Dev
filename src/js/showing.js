// "Now Showing": painted posters on a horizontal rail, pinned with CSS scroll-driven animation.
import { CHARACTERS } from './characters.js';
import { sfx } from './sound.js';

export function renderPosters(track, onPick) {
  track.innerHTML = '';
  CHARACTERS.forEach((c, i) => {
    const li = document.createElement('li');
    li.className = 'poster';
    li.dataset.depthHost = '';
    li.style.setProperty('--c', c.color);
    li.style.setProperty('--a', c.accent);
    li.innerHTML = `
      <figure class="poster-art">
        <img src="${c.img}" srcset="${c.imgSm} 480w, ${c.img} 900w" sizes="(max-width: 760px) 80vw, 34vh" alt="${c.alt}" width="900" height="1200" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async"
          data-depth="${c.depth}" data-focus=".6" data-strength=".034" />
      </figure>
      <div class="poster-type">
        <p class="poster-num">REEL ${String(i + 1).padStart(2, '0')}</p>
        <p class="poster-hi" lang="hi">${c.titleHi}</p>
        <h3 class="poster-title">${c.title}</h3>
        <p class="poster-line">${c.line}</p>
        <p class="poster-meta">${c.tagline} · <span>${c.lang}</span></p>
        <button class="btn btn--hot poster-cta" type="button" data-id="${c.id}">Talk to ${c.short}</button>
      </div>`;
    li.querySelector('button').addEventListener('click', () => { sfx.tear(); onPick(c.id); });
    // pointer tilt (mouse only, respects pause)
    li.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || document.documentElement.classList.contains('motion-paused')) return;
      const r = li.getBoundingClientRect();
      li.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -6}deg`);
      li.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
    });
    li.addEventListener('pointerleave', () => { li.style.setProperty('--rx', '0deg'); li.style.setProperty('--ry', '0deg'); });
    track.append(li);
  });

  // Distance the rail must travel; the CSS animation reads it from --dist.
  const section = track.closest('.showing');
  const measure = () => {
    const dist = Math.max(0, track.scrollWidth - track.parentElement.clientWidth);
    section.style.setProperty('--dist', `${dist}px`);
  };
  new ResizeObserver(measure).observe(track);
  addEventListener('resize', measure);
  measure();
}
