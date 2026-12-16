# Deploy

## Vercel
1. Import this repository in Vercel (framework preset: **Vite**; `vercel.json` already sets the build).
2. Project → Settings → Environment Variables:
   - `GEMINI_API_KEY`: a key from Google AI Studio (**required**). The free tier covers chat, memory, judge and voice.
   - `ENABLE_IMAGES=1`: optional; turns on live poster painting in the Factory (requires billing on the Google project).
   - `CHAT_MODELS` / `TTS_MODELS`: optional, comma-separated model fallback chains.
3. Deploy. Functions in `/api` run as Vercel Functions; the key never reaches the browser.

## Protect your quota
The site is public, so anyone can spend your Gemini quota. The API has per-IP limits and input caps, but serverless memory is per instance. Also:
- Vercel → Firewall → add a **rate-limit rule** on `/api/*` (for example, 30 requests/minute per IP)
- Google Cloud → Billing → **budget alert**, if you enable billing
- Use a **dedicated key** for this site, never one you use elsewhere

## Local
```bash
npm install
GEMINI_API_KEY=... npm run dev      # /api runs inside Vite through the plugin in vite.config.js
```
