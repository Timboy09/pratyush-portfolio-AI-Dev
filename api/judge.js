// POST /api/judge { persona|custom, conversation:[{role,content}], reply, facts } -> rubric scores
// The anchored rubrics are the same as kirdaar/evals/rubrics.py.
import { generateJSON } from './_lib/gemini.js';
import { clip, handle, json, rateLimit, readJSON } from './_lib/http.js';
import { resolvePersona } from './_lib/personas.js';
import { HttpError } from './_lib/gemini.js';

const RUBRICS = `in_character: 1 = assistant voice or breaks character; 3 = recognisable but bland; 5 = only this character could say it
empathy: 1 = ignores or misreads emotion; 3 = generic acknowledgement; 5 = specific, in-voice, user feels seen (if no emotion present, judge warmth/attunement)
memory: 1 = contradicts or invents facts; 3 = ignores relevant facts; 5 = weaves a remembered detail in naturally (if no facts are relevant, score 3)
human_likeness: 1 = lists, headings, over-long, over-polite; 3 = fluent but "written"; 5 = natural chat rhythm and personality
narrative_pull: 1 = dead end; 3 = generic question; 5 = a specific hook the user will want to answer`;

const scoreObj = { type: 'OBJECT', properties: { score: { type: 'INTEGER' }, why: { type: 'STRING' } }, required: ['score', 'why'] };

export const POST = handle(async (request) => {
  rateLimit(request, 'judge', 30);
  const b = await readJSON(request);
  const p = resolvePersona(b);
  if (!p) throw new HttpError(400, 'Unknown character');
  const conv = (b.conversation || []).slice(-8).map((m) => `${m.role === 'assistant' ? p.name : 'User'}: ${clip(m.content, 600)}`).join('\n');
  const out = await generateJSON({
    system: 'You are a strict evaluator of AI roleplay characters for an entertainment app. Scores are integers 1-5. Be critical: 5 is rare.',
    prompt: `CHARACTER: ${p.name}, ${p.tagline}\nFACTS THE USER SHARED: ${JSON.stringify((b.facts || []).slice(0, 10))}\n\nCONVERSATION:\n${conv}\n\nREPLY TO EVALUATE:\n${clip(b.reply, 1500)}\n\nRUBRICS:\n${RUBRICS}\n\nGive each criterion a score and a one-line reason (max 14 words), then a one-line overall verdict in the voice of a stern film censor.`,
    schema: {
      type: 'OBJECT',
      properties: { in_character: scoreObj, empathy: scoreObj, memory: scoreObj, human_likeness: scoreObj, narrative_pull: scoreObj, verdict: { type: 'STRING' } },
      required: ['in_character', 'empathy', 'memory', 'human_likeness', 'narrative_pull', 'verdict'],
    },
    config: { temperature: 0 },
  });
  for (const k of ['in_character', 'empathy', 'memory', 'human_likeness', 'narrative_pull']) {
    out[k] = { score: Math.max(1, Math.min(5, Number(out[k]?.score) || 3)), why: clip(out[k]?.why, 140) };
  }
  out.verdict = clip(out.verdict, 160);
  return json(out);
});
