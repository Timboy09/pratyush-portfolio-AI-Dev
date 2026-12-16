// POST /api/poster { prompt } -> { image: dataURL }  (Nano Banana). Disabled unless ENABLE_IMAGES=1,
// because image generation is billed (the free tier has 0 image quota).
import { image } from './_lib/gemini.js';
import { clip, handle, json, rateLimit, readJSON } from './_lib/http.js';
import { HttpError } from './_lib/gemini.js';

export const POST = handle(async (request) => {
  if (process.env.ENABLE_IMAGES !== '1') throw new HttpError(501, 'Live image generation is switched off');
  rateLimit(request, 'poster', 4);
  const b = await readJSON(request);
  const prompt = `Hand-painted 1970s Bollywood film poster, gouache on canvas, dramatic noir lighting, painted billboard brushwork, halftone print texture, no text, no letters, no watermark. Subject: ${clip(b.prompt, 400)}`;
  const { b64, mime } = await image({ prompt, aspect: '3:4' });
  return json({ image: `data:${mime};base64,${b64}` });
});
