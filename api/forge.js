// POST /api/forge { idea } -> a full persona card the Character Factory renders as a poster
import { generateJSON } from './_lib/gemini.js';
import { clip, handle, json, rateLimit, readJSON } from './_lib/http.js';
import { signLine } from './_lib/sign.js';
import { customPersona, VOICES } from './_lib/personas.js';
import { HttpError } from './_lib/gemini.js';

const S = { type: 'STRING' };
const A = { type: 'ARRAY', items: S };

export const POST = handle(async (request) => {
  rateLimit(request, 'forge', 12);
  const b = await readJSON(request);
  const idea = clip(b.idea, 300).trim();
  if (idea.length < 3) throw new HttpError(400, 'Give me at least a few words of an idea');
  const out = await generateJSON({
    system: 'You are the head writer of an Indian AI-character entertainment studio, writing characters for a chat app. You write specific, vivid, original characters with Indian texture, never generic. Keep content suitable for ages 13+.',
    prompt: `Turn this idea into a character card for a roleplay chat app: "${idea}"

Also design their 1970s hand-painted Bollywood film poster: a punchy English poster title (1-3 words, all caps), the same title in Devanagari (titleHi), a dramatic one-line poster tagline, two hex colours (primary, accent) that suit them, and a one-word symbol from this list for the poster art: ${SYMBOLS.join(', ')}.
Pick a TTS voice from: ${VOICES.join(', ')} and write voiceStyle as a short delivery instruction ("Say this ... like ...").
Write a first message (opening) the character sends to start the chat: in character, 1-2 sentences, with a hook.`,
    schema: {
      type: 'OBJECT',
      properties: {
        name: S, tagline: S, language: S, backstory: S, traits: A, speech: A, hooks: A, boundaries: A,
        voice: S, voiceStyle: S, opening: S,
        poster: { type: 'OBJECT', properties: { title: S, titleHi: S, line: S, primary: S, accent: S, symbol: S }, required: ['title', 'titleHi', 'line', 'primary', 'accent', 'symbol'] },
      },
      required: ['name', 'tagline', 'language', 'backstory', 'traits', 'speech', 'hooks', 'voice', 'voiceStyle', 'opening', 'poster'],
    },
    config: { temperature: 1.0, maxOutputTokens: 1500 },
  });
  const persona = customPersona(out);
  const hex = (h, d) => (/^#[0-9a-f]{6}$/i.test(h || '') ? h : d);
  const poster = {
    title: clip(out.poster?.title, 30).toUpperCase(), titleHi: clip(out.poster?.titleHi, 30), line: clip(out.poster?.line, 90),
    primary: hex(out.poster?.primary, '#e2231a'), accent: hex(out.poster?.accent, '#ffb21a'),
    symbol: SYMBOLS.includes(out.poster?.symbol) ? out.poster.symbol : 'moon',
  };
  const opening = clip(out.opening, 300);
  return json({ persona, poster, opening, openingSig: signLine({ custom: persona }, customPersona(persona), opening) });
});

export const SYMBOLS = ['moon', 'sun', 'ship', 'glass', 'star', 'eye', 'flame', 'crown', 'train', 'mic', 'dagger', 'lotus'];
