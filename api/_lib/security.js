// Contrôles d'origine et identifiant anonyme du visiteur.
import { createHash, timingSafeEqual } from 'node:crypto';

const sha256 = (s) => createHash('sha256').update(String(s)).digest();

/** Code propriétaire (variable OWNER_CODE) : dispense de la limite de messages. Comparaison à temps constant. */
export function isOwner(code) {
  const expected = process.env.OWNER_CODE;
  if (!expected || !code) return false;
  return timingSafeEqual(sha256(code), sha256(expected));
}

const PRODUCTION_ORIGINS = ['https://emmanuel-kouassi-portfolio.vercel.app'];

/** Seuls le domaine du portfolio et localhost peuvent appeler l'API. */
export function isAllowedOrigin(origin) {
  if (!origin) return false;
  const extra = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if ([...PRODUCTION_ORIGINS, ...extra].includes(origin)) return true;
  try {
    const { protocol, hostname } = new URL(origin);
    return protocol === 'http:' && (hostname === 'localhost' || hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

/** IP du visiteur hachée (SHA-256 + sel) : jamais stockée en clair. */
export function visitorKey(request) {
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const ip = forwarded.split(',')[0].trim() || request.headers.get('x-real-ip') || 'inconnue';
  const salt = process.env.RATE_LIMIT_SALT || 'portfolio-emmanuel';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}
