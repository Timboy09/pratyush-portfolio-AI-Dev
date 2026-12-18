// Character Factory: one line of idea -> persona card + poster (+ optional painted art) -> chat.
import { addCustom, toast } from './booth.js';
import { signed } from './voice.js';
import { playScene } from './cinema.js';
import { sfx } from './sound.js';

// Saul-Bass-meets-Bollywood silhouettes, drawn in a 100x100 box.
const SYMBOLS = {
  moon: '<path d="M62 14a38 38 0 1 0 24 62A30 30 0 0 1 62 14z"/><circle cx="20" cy="18" r="2"/><circle cx="84" cy="24" r="1.6"/><circle cx="76" cy="10" r="1.2"/>',
  sun: '<circle cx="50" cy="50" r="22"/><g stroke="currentColor" stroke-width="5" stroke-linecap="round">' + Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<line x1="${50 + 30 * Math.cos(a)}" y1="${50 + 30 * Math.sin(a)}" x2="${50 + 42 * Math.cos(a)}" y2="${50 + 42 * Math.sin(a)}"/>`; }).join('') + '</g>',
  ship: '<path d="M50 8v58M50 12L18 60h32z"/><path d="M50 18l26 42H50z" opacity=".75"/><path d="M12 66h76l-10 14H22z"/><path d="M4 88q12-6 23 0t23 0 23 0 23 0v8H4z"/>',
  glass: '<path d="M30 30h40l-6 58H36z"/><path d="M38 38h24l-1 10H39z" opacity=".55"/><path d="M42 24q-6-8 0-14M52 24q-6-8 0-14M62 24q-6-8 0-14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  star: '<path d="M50 6l11 30h32L67 55l10 31-27-19-27 19 10-31L7 36h32z"/>',
  eye: '<path d="M4 50q46-44 92 0-46 44-92 0z"/><circle cx="50" cy="50" r="16" fill="var(--a)"/><circle cx="50" cy="50" r="7"/>',
  flame: '<path d="M50 6c6 22 30 30 30 56a30 30 0 0 1-60 0c0-14 8-22 14-28 0 12 6 18 12 18-6-16 0-34 4-46z"/>',
  crown: '<path d="M10 74l6-44 20 22 14-32 14 32 20-22 6 44z"/><rect x="10" y="78" width="80" height="10"/>',
  train: '<rect x="22" y="14" width="56" height="58" rx="10"/><rect x="30" y="22" width="40" height="20" rx="3" fill="var(--a)"/><circle cx="34" cy="58" r="5" fill="var(--a)"/><circle cx="66" cy="58" r="5" fill="var(--a)"/><path d="M28 72l-10 18M72 72l10 18M14 90h72" stroke="currentColor" stroke-width="5"/>',
  mic: '<rect x="36" y="8" width="28" height="48" rx="14"/><path d="M24 44a26 26 0 0 0 52 0" fill="none" stroke="currentColor" stroke-width="6"/><path d="M50 70v18M34 90h32" stroke="currentColor" stroke-width="6"/>',
  dagger: '<path d="M50 4l8 54H42z"/><rect x="28" y="58" width="44" height="7" rx="3"/><rect x="45" y="65" width="10" height="22"/><circle cx="50" cy="91" r="6"/>',
  lotus: '<path d="M50 20c10 14 10 34 0 50-10-16-10-36 0-50z"/><path d="M50 70C38 60 24 50 14 52c4 12 18 20 36 18zM50 70c12-10 26-20 36-18-4 12-18 20-36 18z"/><path d="M50 70C42 52 30 40 22 38c0 16 12 28 28 32zM50 70c8-18 20-30 28-32 0 16-12 28-28 32z" opacity=".8"/>',
};

const EXAMPLES = [
  'a Kolkata tram conductor who is secretly a poet',
  'a Goan grandma who runs a haunted heritage-walk tour',
  'a Rajasthani puppet who dreams of becoming a rapper',
  'a Mumbai local-train dabbawala who solves mysteries',
];

const $ = (s) => document.querySelector(s);

export function initFactory() {
  const chips = $('#idea-chips');
  EXAMPLES.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = t;
    b.addEventListener('click', () => { $('#idea').value = t; $('#forge').requestSubmit(); });
    chips.append(b);
  });
  $('#forge').addEventListener('submit', async (e) => {
    e.preventDefault();
    const idea = $('#idea').value.trim();
    if (!idea) return;
    const btn = e.target.querySelector('button');
    btn.disabled = true;
    sfx.clap();
    const out = $('#forge-out');
    out.innerHTML = '<div class="forge-loading"><span class="clapper" aria-hidden="true">🎬</span><br/>The painters are up the scaffolding…</div>';
    document.querySelector('.factory-stage')?.classList.add('is-painting');
    try {
      const res = await fetch('/api/forge', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idea }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'The writers walked out. Try again.');
      render(out, data);
      sfx.brush();
    } catch (err) { out.innerHTML = ''; toast(err.message); }
    finally { btn.disabled = false; document.querySelector('.factory-stage')?.classList.remove('is-painting'); }
  });
}

function render(out, { persona, poster, opening, openingSig }) {
  signed(opening, openingSig); // lets 🎬 and the booth voice this opening line
  out.innerHTML = `
    <article class="forged">
      <div class="gen-poster" style="--p:${poster.primary};--a:${poster.accent}">
        <div class="halo" aria-hidden="true"></div>
        <svg class="sym" viewBox="0 0 100 100" fill="#0b0912" style="color:#0b0912" aria-hidden="true">${SYMBOLS[poster.symbol] || SYMBOLS.moon}</svg>
        <p class="hi" lang="hi"></p><p class="ti"></p><p class="li"></p>
        <p class="cr">A CINEMACHINE ORIGINAL · CHARACTER BY YOU · POWERED BY KIRDAAR</p>
      </div>
      <div class="card">
        <h3></h3><p class="tl"></p>
        <dl>
          <div><dt>Backstory</dt><dd class="bs"></dd></div>
          <div><dt>Personality</dt><dd><ul class="tr"></ul></dd></div>
          <div><dt>Story hooks</dt><dd><ul class="hk"></ul></dd></div>
          <div><dt>Voice</dt><dd class="vc"></dd></div>
        </dl>
        <div class="actions"><button class="btn btn--hot" type="button" data-go>Chat with them in the Booth</button><button class="btn btn--ghost" type="button" data-scene>🎬 Watch their entrance</button></div>
      </div>
    </article>`;
  const q = (s) => out.querySelector(s);
  q('.hi').textContent = poster.titleHi; q('.ti').textContent = poster.title; q('.li').textContent = poster.line;
  q('.gen-poster').setAttribute('aria-label', `Poster for ${persona.name}: ${poster.line}`);
  q('.gen-poster').setAttribute('role', 'img');
  q('h3').textContent = persona.name; q('.tl').textContent = persona.tagline; q('.bs').textContent = persona.backstory;
  for (const [sel, items] of [['.tr', persona.traits], ['.hk', persona.hooks]]) {
    items.forEach((t) => { const li = document.createElement('li'); li.textContent = t; q(sel).append(li); });
  }
  q('.vc').textContent = `${persona.voice} · ${persona.voiceStyle || persona.language}`;
  q('[data-go]').addEventListener('click', () => addCustom({ persona, poster, opening, openingSig }));
  q('[data-scene]').addEventListener('click', () => playScene(
    { id: `forge-${persona.name}`, name: persona.name, titleHi: poster.titleHi, color: poster.primary },
    opening, { custom: persona, text: opening }));
  out.querySelector('.forged').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
