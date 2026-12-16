import { defineConfig } from 'vite';
import { Readable } from 'node:stream';

// Runs /api/*.js (Vercel Web-handler functions) inside the Vite dev server,
// so `npm run dev` behaves like production on Vercel.
const vercelApi = () => ({
  name: 'vercel-api-dev',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const m = /^\/api\/([a-z-]+)(?:\?.*)?$/.exec(req.url || '');
      if (!m) return next();
      try {
        const mod = await server.ssrLoadModule(`/api/${m[1]}.js`);
        const fn = mod[req.method];
        if (!fn) { res.statusCode = 405; return res.end('Method not allowed'); }
        const chunks = [];
        for await (const c of req) chunks.push(c);
        const ac = new AbortController();
        res.on('close', () => ac.abort());
        const request = new Request(`http://localhost${req.url}`, {
          method: req.method, headers: req.headers, signal: ac.signal,
          body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks),
        });
        const response = await fn(request);
        res.statusCode = response.status;
        response.headers.forEach((v, k) => res.setHeader(k, v));
        if (response.body) Readable.fromWeb(response.body).pipe(res); else res.end();
      } catch (e) {
        console.error(e);
        res.statusCode = 500; res.end(JSON.stringify({ error: String(e.message || e) }));
      }
    });
  },
});

export default defineConfig({
  plugins: [vercelApi()],
  build: { rollupOptions: { input: { main: 'index.html', newfaces: 'new-faces/index.html' } } },
});
