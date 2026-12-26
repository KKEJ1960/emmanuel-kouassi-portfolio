import { defineConfig, loadEnv } from 'vite';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Détecte au démarrage si un avatar GLB a été ajouté dans public/models/.
// Évite une requête 404 (et donc une erreur console) quand le fichier n'existe pas.
// Après avoir ajouté avatar.glb, relancer `npm run dev`.
const hasAvatar = existsSync(resolve(import.meta.dirname, 'public/models/avatar.glb'));

// Vidéos de présentation disponibles (public/videos/<id>.mp4 ou .webm + <id>-poster.jpg).
// Seules celles-ci sont affichées ; sinon la carte garde sa couverture animée. Relancer le serveur après ajout.
const videosDir = resolve(import.meta.dirname, 'public/videos');
const videos = existsSync(videosDir)
  ? [...new Set(readdirSync(videosDir).map((f) => f.match(/^(.+)\.(mp4|webm)$/i)?.[1]).filter(Boolean))]
      .filter((id) => existsSync(resolve(videosDir, `${id}-poster.jpg`)))
      .map((id) => ({
        id,
        webm: existsSync(resolve(videosDir, `${id}.webm`)),
        mp4: existsSync(resolve(videosDir, `${id}.mp4`)),
      }))
  : [];

/**
 * En local (npm run dev / preview), sert les fonctions serverless /api/chat et /api/projets comme le ferait Vercel.
 * Les variables (GEMINI_API_KEY…) restent côté Node : elles ne sont jamais injectées dans le bundle.
 */
function localApi() {
  const files = {
    '/api/chat': resolve(import.meta.dirname, 'api/chat.js'),
    '/api/projets': resolve(import.meta.dirname, 'api/projets.js'),
  };
  const handle = (load) => async (req, res, next) => {
    const route = req.url.split('?')[0];
    const file = Object.hasOwn(files, route) ? files[route] : null;
    if (!file) return next();
    try {
      const mod = await load(file);
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
      headers.set('x-forwarded-for', req.socket.remoteAddress || '127.0.0.1');
      const request = new Request(`http://localhost${req.url}`, {
        method: req.method,
        headers,
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks),
      });
      const handler = mod[req.method] || mod.GET;
      const response = await handler(request);
      res.statusCode = response.status;
      response.headers.forEach((v, k) => res.setHeader(k, v));
      if (response.body) {
        const reader = response.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
      }
      res.end();
    } catch (err) {
      console.error(`[${route}]`, err);
      res.statusCode = 500;
      res.end();
    }
  };
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(handle((file) => server.ssrLoadModule(file)));
    },
    configurePreviewServer(server) {
      server.middlewares.use(handle((file) => import(pathToFileURL(file).href)));
    },
  };
}

export default defineConfig(({ mode }) => {
  // Variables serveur (non préfixées VITE_) pour la fonction locale ; jamais exposées au navigateur
  const env = loadEnv(mode, import.meta.dirname, '');
  for (const key of ['GEMINI_API_KEY', 'GEMINI_MODEL', 'GEMINI_EMBEDDING_MODEL', 'GEMINI_THINKING_LEVEL', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN', 'OWNER_CODE', 'GITHUB_TOKEN']) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }

  return {
    define: {
      __HAS_AVATAR__: JSON.stringify(hasAvatar),
      __VIDEOS__: JSON.stringify(videos),
    },
    plugins: [localApi()],
    // Port dédié : 5173 est déjà utilisé (et mis en cache par un service worker) par d'autres projets
    server: { port: 5180 },
    preview: { port: 4180 },
    // pdfmake (chargé à la demande sur /cv) est pré-optimisé dès le démarrage du serveur de dev
    optimizeDeps: { include: ['pdfmake'] },
    build: {
      chunkSizeWarningLimit: 1100,
      // Pages : le portfolio (/), le CV (/cv) et la confidentialité (/confidentialite).
      // (Vite 8 : rollupOptions est un alias de rolldownOptions.)
      rollupOptions: {
        input: {
          main: resolve(import.meta.dirname, 'index.html'),
          cv: resolve(import.meta.dirname, 'cv.html'),
          confidentialite: resolve(import.meta.dirname, 'confidentialite.html'),
        },
      },
    },
  };
});
