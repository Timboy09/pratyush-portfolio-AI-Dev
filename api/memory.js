// POST /api/memory { user, reply, facts:[string] } -> { facts:[string] }
// Long-term memory extraction, same idea as kirdaar/memory.py (tier 3: atomic user facts).
import { generateJSON } from './_lib/gemini.js';
import { clip, handle, json, rateLimit, readJSON } from './_lib/http.js';

export const POST = handle(async (request) => {
  rateLimit(request, 'memory', 60);
  const b = await readJSON(request);
  const known = (b.facts || []).slice(0, 12).map((f) => clip(f, 200));
  const out = await generateJSON({
    prompt: `Extract NEW durable facts about the USER from this exchange: name, city, relationships, plans, dates, preferences, fears, goals, mood causes.
Use ONLY what the USER line itself states about the user; the CHARACTER line is context only (never store story events, the character's ideas, or guesses). Ignore small talk. Write each fact as a short third-person phrase ("Name is Arjun", "Has an interview tomorrow and is anxious").
Do not repeat facts already known. Return an empty list if nothing new.

Already known: ${JSON.stringify(known)}
USER: ${clip(b.user, 1200)}
CHARACTER: ${clip(b.reply, 1200)}`,
    schema: { type: 'OBJECT', properties: { facts: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['facts'] },
    config: { temperature: 0 },
  });
  const fresh = (out.facts || []).map((f) => clip(f, 160)).filter((f) => f && !known.some((k) => k.toLowerCase() === f.toLowerCase()));
  return json({ facts: fresh.slice(0, 4) });
});
