// "The Machine": the engineering behind the characters. LIVE = runs on this page; REPO = in the Kirdaar repo.
import { LINKS } from './config.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// single pass, so later rules never re-match markup inserted by earlier ones
const TOKEN = /("[^"\n]*"|'[^'\n]*')|(#[^\n]*|\/\/[^\n]*)|\b(def|return|class|for|if|await|async|const|import|from)\b/g;
const code = (s) => esc(s).replace(TOKEN, (m, str, com, kw) =>
  str ? `<span class="s">${str}</span>` : com ? `<span class="c">${com}</span>` : `<span class="k">${kw}</span>`);

const STAGES = [
  { t: 'Persona cards', tags: ['LIVE', 'REPO'], a: '#e8261b',
    p: 'Writers author characters as <b>YAML cards</b>. One deterministic renderer turns a card into the system prompt, so chat, training data and evals all see the <b>same character</b>.',
    c: `id: bhai\nname: Raghu Bhai\nspeech_rules:\n  - Gives advice as a story, never a list\nhooks:\n  - A white Scorpio has watched the stall for 3 days\nboundaries:\n  - Never gives real crime instructions` },
  { t: 'Three-tier memory', tags: ['LIVE', 'REPO'], a: '#ffb21a',
    p: '<b>Working window</b> (recent turns), <b>rolling summary</b> (story so far) and <b>long-term facts</b>, which are extracted after every turn, embedded and retrieved by similarity. Prompts stay bounded and memory becomes <b>testable</b>. Watch it fill in the Booth.',
    c: `def context_block(self, query):\n    parts = [f"## Story so far\\n{self.summary}"]\n    facts = self.recall(query)          # top-k by cosine\n    parts.append("## What you remember\\n" + bullets(facts))\n    return "\\n\\n".join(parts)` },
  { t: 'Streaming + guards', tags: ['LIVE', 'REPO'], a: '#1fe0cf',
    p: 'Replies stream token by token, and <b>time to first token</b> is measured on every message (see the Booth telemetry). Zero-cost guards catch <b>character breaks</b>, leaked speaker labels and the model writing the user\'s lines.',
    c: `AI_BREAK = re.compile(r"as an ai|language model|i'm an ai", re.I)\n\ndef repair(text, persona):\n    text = strip_speaker_prefix(text, persona.name)\n    text = cut_at("\\nUser:", text)    # spoke_for_user\n    return text, flags` },
  { t: 'Evals: the Censor Board', tags: ['LIVE', 'REPO'], a: '#ff2e88',
    p: '<b>LLM-as-judge</b> with anchored 1–5 rubrics for in-character, empathy, memory, human-likeness and narrative pull. Pairwise A/B judging runs <b>in both orders</b> to cancel position bias. Scripted scenarios plant facts early and probe them later.',
    c: `- user: Mera naam Arjun hai\n  plant: "User's name is Arjun"\n- {user: "Chai badhiya hai", score: false}\n- user: Mera naam yaad hai?\n  probe: [Arjun]          # memory_probe_acc` },
  { t: 'Synthetic data → LoRA SFT', tags: ['REPO'], a: '#e8261b',
    p: 'A teacher model writes conversations across <b>user types × moods</b>. A judge plus heuristics filters them, and only the best become training data. <b>LoRA SFT with assistant-only loss</b> teaches the voice, not the user. System prompts stay in, so one adapter serves <b>many</b> characters.',
    c: `SFTConfig(assistant_only_loss=True, num_train_epochs=2,\n          learning_rate=1e-4, lr_scheduler_type="cosine")\nLoraConfig(r=16, lora_alpha=32, target_modules="all-linear")` },
  { t: 'On-policy DPO', tags: ['REPO'], a: '#ffb21a',
    p: 'Sample N replies from <b>my own SFT model</b> for the same context, judge them and keep (best, worst) pairs. DPO then trains against the <b>SFT reference</b>, with checks for length exploitation.',
    c: `model = PeftModel.from_pretrained(base, sft).merge_and_unload()\n# ref = adapter-disabled model = the SFT model\nDPOTrainer(model, DPOConfig(beta=0.1), peft_config=fresh_lora)` },
  { t: 'Self-hosted serving', tags: ['REPO'], a: '#1fe0cf',
    p: '<b>vLLM</b> with prefix caching (every turn repeats a long persona prompt) and <b>multi-LoRA</b> (one base model in VRAM, many characters). A load tester reports TTFT p50/p95, inter-token latency, throughput and <b>$ per 1,000 messages</b>.',
    c: `vllm serve Qwen/... --enable-prefix-caching \\\n  --enable-lora --max-loras 4 --max-lora-rank 16\n\nconc  TTFT p50  TTFT p95  tok/s   $/1k msgs` },
  { t: 'Engagement metrics + A/B', tags: ['REPO'], a: '#ff2e88',
    p: 'The numbers AI entertainment lives on: <b>messages per session</b>, D1/D7 retention, user effort and break rate. Stable hash bucketing plus <b>bootstrap confidence intervals</b>, because session depth is heavily skewed.',
    c: `assign(user_id, "dpo_v2", ["control", "dpo"])\ncompare_depth(control, treatment)\n# {'lift_pct': .., 'ci95_diff': (lo, hi), 'significant': ..}` },
  { t: 'Voice', tags: ['LIVE', 'REPO'], a: '#e8261b',
    p: 'Every character has a cast voice (press 🔊 in the Booth). For real-time voice, a <b>sentence chunker</b> (Devanagari-aware) starts text-to-speech before the LLM finishes, which optimises <b>time to first audio</b>.',
    c: `HARD = re.compile(r"([.!?।]+)(\\s+|$)")   # incl. danda\nfor chunk in chunk_for_tts(engine.stream_reply(text)):\n    play(tts.synth(chunk, persona.voice_id))` },
];

export function renderMachine(list) {
  list.innerHTML = STAGES.map((s, i) => `
    <li class="stage" style="--accent:${s.a}">
      <div class="stage-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</div>
      <div><h3>${s.t} ${s.tags.map((t) => `<span class="tag ${t === 'LIVE' ? 'tag--live' : ''}">${t}</span>`).join('')}</h3><p>${s.p}</p></div>
      <pre aria-label="Code excerpt"><code>${code(s.c)}</code></pre>
    </li>`).join('') + `
    <li class="stage stage--cta" style="--accent:#ffb21a">
      <div class="stage-num" aria-hidden="true">★</div>
      <div><h3>Read the code</h3><p>Everything marked REPO is open source, with tests: <b>persona cards, memory, guards, eval harness, data generation, SFT, DPO, serving, metrics and voice.</b></p></div>
      <div><a class="btn btn--hot" href="${LINKS.kirdaar}" target="_blank" rel="noopener">Kirdaar on GitHub ↗</a></div>
    </li>`;
}
