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
          data-depth="${c.depth}" data-focus=".6" data-strength=".02" />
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

  // Pinned on desktop, the posters must fit the screen they're pinned to: on a wide, short window
  // a fixed poster size spilled past the bottom and clipped the cards and their buttons.
  const section = track.closest('.showing');
  const sticky = section.querySelector('.showing-sticky');
  const fit = () => {
    section.style.removeProperty('--pw'); section.classList.remove('is-free');
    if (getComputedStyle(sticky).position !== 'sticky') return;
    const cs = getComputedStyle(sticky);
    const kids = [...sticky.children].filter((k) => k.offsetParent !== null);
    const gap = parseFloat(cs.rowGap) || 0;
    for (let i = 0; i < 3; i++) {
      const need = kids.reduce((n, k) => n + k.offsetHeight, 0) + gap * (kids.length - 1) + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      const over = need - sticky.clientHeight;
      if (over <= 0) break;
      const p = track.firstElementChild;
      // a poster's height is about 4/3 of its width plus the type block, so shrink the width by 3/4 of the overflow
      const w = p.offsetWidth - over * 0.75 - 4;
      // too short a screen to pin posters at a readable size: let the rail scroll on its own instead
      if (w < 240) { section.style.removeProperty('--pw'); section.classList.add('is-free'); return; }
      section.style.setProperty('--pw', `${w}px`);
    }
  };
  // Distance the rail must travel; the CSS animation reads it from --dist.
  const measure = () => {
    fit();
    const dist = section.classList.contains('is-free') ? 0 : Math.max(0, track.scrollWidth - track.parentElement.clientWidth);
    section.style.setProperty('--dist', `${dist}px`);
  };
  let t = 0;
  const later = () => { cancelAnimationFrame(t); t = requestAnimationFrame(measure); };
  addEventListener('resize', later);
  document.fonts?.ready.then(later);
  measure();
}
