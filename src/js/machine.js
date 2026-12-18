// "The Machine": the engineering behind the characters. LIVE = runs on this page; REPO = in the Kirdaar repo.
import { LINKS } from './config.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// single pass, so later rules never re-match markup inserted by earlier ones
const TOKEN = /("[^"\n]*"|'[^'\n]*')|(#[^\n]*|\/\/[^\n]*)|\b(def|return|class|for|if|await|async|const|import|from)\b/g;
const code = (s) => esc(s).replace(TOKEN, (m, str, com, kw) =>
  str ? `<span class="s">${str}</span>` : com ? `<span class="c">${com}</span>` : `<span class="k">${kw}</span>`);

const STAGES = [
  { f: '01-persona', focus: 0.3, alt: "Painting of a screenwriter's desk at night: a typewriter, and a corkboard of character sketches joined by red string.", t: 'Persona cards', tags: ['LIVE', 'REPO'], a: '#e8261b',
    p: 'Writers author characters as <b>YAML cards</b>. One deterministic renderer turns a card into the system prompt, so chat, training data and evals all see the <b>same character</b>.',
    c: `id: bhai\nname: Raghu Bhai\nspeech_rules:\n  - Gives advice as a story, never a list\nhooks:\n  - A white Scorpio has watched the stall for 3 days\nboundaries:\n  - Never gives real crime instructions` },
  { f: '02-memory', focus: 0.4, alt: 'Painting of a film archive: an old archivist pulls one glowing canister from towering shelves of film cans.', t: 'Three-tier memory', tags: ['LIVE', 'REPO'], a: '#ffb21a',
    p: '<b>Working window</b> (recent turns), <b>rolling summary</b> (story so far) and <b>long-term facts</b>, which are extracted after every turn, embedded and retrieved by similarity. Prompts stay bounded and memory becomes <b>testable</b>. Watch it fill in the Booth.',
    c: `def context_block(self, query):\n    parts = [f"## Story so far\\n{self.summary}"]\n    facts = self.recall(query)          # top-k by cosine\n    parts.append("## What you remember\\n" + bullets(facts))\n    return "\\n\\n".join(parts)` },
  { f: '03-stream', focus: 0.5, alt: 'Painting of 35mm film racing through a projector gate, light bursting through a single frame.', t: 'Streaming + guards', tags: ['LIVE', 'REPO'], a: '#1fe0cf',
    p: 'Replies stream token by token, and <b>time to first token</b> is measured on every message (see the Booth telemetry). Zero-cost guards catch <b>character breaks</b>, leaked speaker labels and the model writing the user\'s lines.',
    c: `AI_BREAK = re.compile(r"as an ai|language model|i'm an ai", re.I)\n\ndef repair(text, persona):\n    text = strip_speaker_prefix(text, persona.name)\n    text = cut_at("\\nUser:", text)    # spoke_for_user\n    return text, flags` },
  { f: '04-censor', focus: 0.45, alt: 'Painting of three stern censor-board judges at a long table with scorecards and a rubber stamp.', t: 'Evals: the Censor Board', tags: ['LIVE', 'REPO'], a: '#ff2e88',
    p: '<b>LLM-as-judge</b> with anchored 1–5 rubrics for in-character, empathy, memory, human-likeness and narrative pull. Pairwise A/B judging runs <b>in both orders</b> to cancel position bias. Scripted scenarios plant facts early and probe them later.',
    c: `- user: Mera naam Arjun hai\n  plant: "User's name is Arjun"\n- {user: "Chai badhiya hai", score: false}\n- user: Mera naam yaad hai?\n  probe: [Arjun]          # memory_probe_acc` },
  { f: '05-rehearsal', focus: 0.3, alt: 'Painting of a director coaching a row of young actors reading scripts in a rehearsal room.', t: 'Synthetic data → LoRA SFT', tags: ['REPO'], a: '#e8261b',
    p: 'A teacher model writes conversations across <b>user types × moods</b>. A judge plus heuristics filters them, and only the best become training data. <b>LoRA SFT with assistant-only loss</b> teaches the voice, not the user. System prompts stay in, so one adapter serves <b>many</b> characters.',
    c: `SFTConfig(assistant_only_loss=True, num_train_epochs=2,\n          learning_rate=1e-4, lr_scheduler_type="cosine")\nLoraConfig(r=16, lora_alpha=32, target_modules="all-linear")` },
  { f: '06-editor', focus: 0.4, alt: 'Painting of a film editor holding two strips of film up to a light box to compare takes.', t: 'On-policy DPO', tags: ['REPO'], a: '#ffb21a',
    p: 'Sample N replies from <b>my own SFT model</b> for the same context, judge them and keep (best, worst) pairs. DPO then trains against the <b>SFT reference</b>, with checks for length exploitation.',
    c: `model = PeftModel.from_pretrained(base, sft).merge_and_unload()\n# ref = adapter-disabled model = the SFT model\nDPOTrainer(model, DPOConfig(beta=0.1), peft_config=fresh_lora)` },
  { f: '07-booths', focus: 0.3, alt: 'Painting of a long projection booth where a row of identical projectors run at once.', t: 'Self-hosted serving', tags: ['REPO'], a: '#1fe0cf',
    p: '<b>vLLM</b> with prefix caching (every turn repeats a long persona prompt) and <b>multi-LoRA</b> (one base model in VRAM, many characters). A load tester reports TTFT p50/p95, inter-token latency, throughput and <b>$ per 1,000 messages</b>.',
    c: `vllm serve Qwen/... --enable-prefix-caching \\\n  --enable-lora --max-loras 4 --max-lora-rank 16\n\nconc  TTFT p50  TTFT p95  tok/s   $/1k msgs` },
  { f: '08-boxoffice', focus: 0.4, alt: 'Painting of a cinema box office on a rainy night, umbrellas crowding the ticket window.', t: 'Engagement metrics + A/B', tags: ['REPO'], a: '#ff2e88',
    p: 'The numbers AI entertainment lives on: <b>messages per session</b>, D1/D7 retention, user effort and break rate. Stable hash bucketing plus <b>bootstrap confidence intervals</b>, because session depth is heavily skewed.',
    c: `assign(user_id, "dpo_v2", ["control", "dpo"])\ncompare_depth(control, treatment)\n# {'lift_pct': .., 'ci95_diff': (lo, hi), 'significant': ..}` },
  { f: '09-dubbing', focus: 0.2, alt: 'Painting of a voice artist in headphones at a ribbon microphone in a vintage dubbing studio.', t: 'Voice', tags: ['LIVE', 'REPO'], a: '#e8261b',
    p: 'Every character has a cast voice (press 🔊 in the Booth). For real-time voice, a <b>sentence chunker</b> (Devanagari-aware) starts text-to-speech before the LLM finishes, which optimises <b>time to first audio</b>.',
    c: `HARD = re.compile(r"([.!?।]+)(\\s+|$)")   # incl. danda\nfor chunk in chunk_for_tts(engine.stream_reply(text)):\n    play(tts.synth(chunk, persona.voice_id))` },
  { t: 'Living paintings', tags: ['LIVE'], a: '#1fe0cf', compare: true,
    p: 'Every painting here is two images: the art, painted with <b>Nano Banana 3</b>, and a depth map estimated by <b>Depth Anything V2</b>. A small <b>WebGL shader</b> shifts each pixel by its depth as you move, so a flat painting becomes a stage set. The loops are <b>Veo 3.1</b> clips, each eased back into its own opening with a one-second crossfade, so they wrap with no cut. Drag the slider to see what the machine sees.',
    c: `// find the texel that lands here: q = uv + off * (depth(q) - focus)\nvec2 q = uv;\nfor (int i = 0; i < 4; i++)\n  q = uv + off * (texture2D(dep, q).r - focus);\ngl_FragColor = texture2D(img, q);` },
];

const frame = (s, i) => {
  const num = `<span class="stage-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>`;
  if (s.compare) {
    return `<figure class="stage-frame stage-frame--compare" data-depth-host style="--cut:50%">
      <img src="/depth/loop-bhai-art.webp" width="1280" height="720" loading="lazy" decoding="async" alt="Raghu Bhai's chai stall, the painting used for the depth comparison." data-depth="/depth/loop-bhai.webp" data-focus=".55" data-strength=".02" style="object-position:40% 45%" />
      <img class="depth-view" src="/depth/loop-bhai.webp" width="640" height="360" loading="lazy" decoding="async" alt="The same scene as a depth map: near things bright, far things dark." style="object-position:40% 45%" />
      <span class="compare-line" aria-hidden="true"></span>
      <span class="compare-tag compare-tag--l" aria-hidden="true">Painting</span><span class="compare-tag compare-tag--r" aria-hidden="true">Depth</span>
      <input class="compare-range" type="range" min="0" max="100" value="50" aria-label="Wipe between the painting and its depth map" />
      ${num}</figure>`;
  }
  return `<figure class="stage-frame" data-depth-host>
      <img src="/art/frames/${s.f}.webp" width="880" height="660" loading="lazy" decoding="async" alt="${s.alt.replace(/"/g, '&quot;')}" data-depth="/depth/frames/${s.f}.webp" data-focus="${s.focus}" data-strength=".018" />
      ${num}</figure>`;
};

export function renderMachine(list) {
  list.innerHTML = STAGES.map((s, i) => `
    <li class="stage" style="--accent:${s.a}">
      ${frame(s, i)}
      <div class="stage-copy"><h3>${s.t} ${s.tags.map((t) => `<span class="tag ${t === 'LIVE' ? 'tag--live' : ''}">${t}</span>`).join('')}</h3><p>${s.p}</p></div>
      <pre aria-label="Code excerpt"><code>${code(s.c)}</code></pre>
    </li>`).join('') + `
    <li class="stage stage--cta" style="--accent:#ffb21a">
      <div class="stage-num" aria-hidden="true">★</div>
      <div class="stage-copy"><h3>Read the code</h3><p>Everything marked REPO is open source, with tests: <b>persona cards, memory, guards, eval harness, data generation, SFT, DPO, serving, metrics and voice.</b></p></div>
      <div><a class="btn btn--hot" href="${LINKS.kirdaar}" target="_blank" rel="noopener">Kirdaar on GitHub ↗</a></div>
    </li>`;
}

/** The depth comparison wipe in the Living paintings stage. */
export function initCompare(list) {
  list.querySelectorAll('.stage-frame--compare').forEach((fig) => {
    const range = fig.querySelector('.compare-range');
    const set = () => fig.style.setProperty('--cut', `${range.value}%`);
    range.addEventListener('input', set);
    set();
  });
}
