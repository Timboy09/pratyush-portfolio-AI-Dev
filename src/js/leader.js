// Opening: a title card asks "with sound or silently?", then a film-leader countdown
// (3·2·1 with beeps over the projector when sound is on) reveals the site.
// Shown once per session. Reduced motion skips the countdown but keeps the choice.
import { setSound, sfx } from './sound.js';
import { CHARACTERS } from './characters.js';

/** A returning visitor with a saved conversation is greeted by name of the character who remembers them. */
function welcomeBack(el) {
  let kept; try { kept = JSON.parse(localStorage.getItem('cm-booth-v1') || 'null'); } catch { return; }
  const ids = Object.keys(kept?.cast || {});
  if (!ids.length && !kept?.custom?.length) return;
  const who = CHARACTERS.find((c) => c.id === (ids.includes(kept.active) ? kept.active : ids[0]))?.name;
  el.querySelector('.leader-kicker').textContent = 'Welcome back';
  el.querySelector('.leader-hint').textContent = who ? `${who} remembers where you left off.` : 'Your characters remember where you left off.';
}

export function leader() {
  const el = document.getElementById('leader');
  if (!el) return;
  let seen = false;
  try { seen = sessionStorage.getItem('cm-leader') === '1'; } catch { /* private mode */ }
  if (seen) { el.remove(); return; }
  welcomeBack(el);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const num = el.querySelector('.leader-num');
  const timers = [];
  let stopProjector = () => {};
  const inert = document.querySelectorAll('body > :not(#leader):not(script)');
  inert.forEach((n) => { n.inert = true; });

  const finish = () => {
    timers.forEach(clearTimeout);
    stopProjector();
    try { sessionStorage.setItem('cm-leader', '1'); } catch { /* private mode */ }
    inert.forEach((n) => { n.inert = false; });
    el.classList.add('leader--out');
    setTimeout(() => el.remove(), 650);
  };

  const roll = async (withSound) => {
    el.removeEventListener('keydown', onKey);
    await setSound(withSound);
    if (reduce) { finish(); return; }
    el.classList.add('leader--run');
    stopProjector = sfx.projector(0.14);
    [3, 2, 1].forEach((n, i) => timers.push(setTimeout(() => { num.textContent = n; sfx.beep(); }, i * 560)));
    timers.push(setTimeout(() => { el.classList.add('leader--title'); stopProjector(); sfx.whoosh(); }, 1680));
    timers.push(setTimeout(finish, 2700));
    el.addEventListener('click', finish, { once: true }); // click again to skip the countdown
  };
  const onKey = (e) => { if (e.key === 'Escape') roll(false); };

  el.querySelector('[data-enter="sound"]').addEventListener('click', (e) => { e.stopPropagation(); roll(true); });
  el.querySelector('[data-enter="silent"]').addEventListener('click', (e) => { e.stopPropagation(); roll(false); });
  el.addEventListener('keydown', onKey);
  el.querySelector('[data-enter="sound"]').focus();
}
