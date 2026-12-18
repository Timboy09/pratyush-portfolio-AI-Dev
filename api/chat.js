// POST /api/chat  { persona | custom, messages:[{role,content}], memory:[string] } -> text/plain stream
import { streamText } from './_lib/gemini.js';
import { clip, handle, rateLimit, readJSON } from './_lib/http.js';
import { resolvePersona, systemPrompt } from './_lib/personas.js';
import { HttpError } from './_lib/gemini.js';
import { SIG_MARK, signLine } from './_lib/sign.js';

export const POST = handle(async (request) => {
  rateLimit(request, 'chat', 60);
  const body = await readJSON(request);
  const persona = resolvePersona(body);
  if (!persona) throw new HttpError(400, 'Unknown character');
  const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-16)
    .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: clip(m.content, 1200) }));
  if (!messages.length || messages.at(-1).role !== 'user') throw new HttpError(400, 'Last message must be from the user');

  const gen = streamText({ system: systemPrompt(persona, body.memory), messages, signal: request.signal });
  const first = await gen.next(); // surface upstream errors as JSON before streaming starts
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let said = '';
      try {
        if (!first.done) { said += first.value; controller.enqueue(enc.encode(first.value)); }
        for await (const delta of gen) { said += delta; controller.enqueue(enc.encode(delta)); }
        // a finished reply ends with its voice signature, so /api/voice will speak it (api/_lib/sign.js)
        if (said.trim()) controller.enqueue(enc.encode(SIG_MARK + signLine(body, persona, said)));
      } catch (e) { console.error(e); }
      controller.close();
    },
  });
  return new Response(stream, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
});
