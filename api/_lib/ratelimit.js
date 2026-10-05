// Limites anti-abus : 15 messages / heure et 40 / jour par visiteur (IP hachée).
// Upstash Redis en production ; compteur en mémoire en local si les variables sont absentes.
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const LIMITS = [
  { name: 'heure', max: 15, windowMs: 60 * 60 * 1000, upstash: '1 h' },
  { name: 'jour', max: 40, windowMs: 24 * 60 * 60 * 1000, upstash: '1 d' },
];

let limiters = null;

function upstashLimiters() {
  // Noms standard Upstash, ou ceux créés par l'intégration Vercel Marketplace (KV_REST_API_*)
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  const redis = new Redis({ url, token });
  return LIMITS.map(
    (l) =>
      new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(l.max, l.upstash),
        prefix: `portfolio-chat:${l.name}`,
        analytics: false,
      }),
  );
}

// Repli en mémoire (développement local uniquement : non partagé entre instances serverless)
const memory = new Map();
function memoryLimit(key) {
  const now = Date.now();
  const hits = (memory.get(key) || []).filter((t) => now - t < LIMITS[1].windowMs);
  const blocked = LIMITS.some((l) => hits.filter((t) => now - t < l.windowMs).length >= l.max);
  if (!blocked) hits.push(now);
  memory.set(key, hits);
  return !blocked;
}

/** true si le visiteur peut envoyer un message. */
export async function allowRequest(visitorKey) {
  if (limiters === null) limiters = upstashLimiters() || false;
  if (!limiters) return memoryLimit(visitorKey);
  const results = await Promise.all(limiters.map((l) => l.limit(visitorKey)));
  return results.every((r) => r.success);
}
