// Base de connaissances (RAG sans base de données) : morceaux de texte + vecteurs, générés au build
// par scripts/build-knowledge.js dans api/_data/knowledge.json.
import { readFileSync } from 'node:fs';
import { embed } from './gemini.js';
import { neutralize } from './prompt.js';

const FILE = new URL('../_data/knowledge.json', import.meta.url);
let cache = null;

export function loadKnowledge() {
  if (!cache) {
    try {
      cache = JSON.parse(readFileSync(FILE, 'utf8'));
    } catch {
      cache = { chunks: [] };
    }
  }
  return cache;
}

const dot = (a, b) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};

/**
 * Retrouve les k morceaux les plus proches de la question (similarité cosinus ; vecteurs déjà normalisés).
 * Si les vecteurs ne sont pas disponibles, renvoie tout le profil (il est court).
 */
export async function retrieve(question, k = 4) {
  const { chunks } = loadKnowledge();
  const withVectors = chunks.filter((c) => Array.isArray(c.vector) && c.vector.length);
  if (!withVectors.length) return chunks;

  const [q] = await embed([question]);
  return withVectors
    .map((c) => ({ ...c, score: dot(q, c.vector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/** Tout le profil (CV + projets) : utilisé pour l'analyse d'offre. */
export function fullProfile() {
  return loadKnowledge().chunks;
}

/** Met en forme les morceaux pour le prompt. */
export const formatContext = (chunks) =>
  chunks.map((c) => neutralize(`[${c.source} · ${c.title}]\n${c.text}`)).join('\n\n');
