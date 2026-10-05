// Accès à l'API Gemini (côté serveur uniquement : la clé ne quitte jamais le serveur).
import { GoogleGenAI } from '@google/genai';

// Modèle Flash stable le plus récent (doc officielle, octobre 2026) ; surchargeable par GEMINI_MODEL.
export const CHAT_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
// Modèle d'embedding stable ; surchargeable par GEMINI_EMBEDDING_MODEL.
export const EMBEDDING_MODEL = process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-2';
export const EMBEDDING_DIM = 768;

let client = null;

export function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY manquante');
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
}

/** Normalise un vecteur (norme 1) : la similarité cosinus devient un simple produit scalaire. */
export function normalize(v) {
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
}

/**
 * Embeddings d'une liste de textes : un appel par texte (gemini-embedding-2 est multimodal et
 * fusionnerait un tableau de contenus en un seul vecteur). 5 appels en parallèle au maximum.
 */
export async function embed(texts) {
  const ai = getClient();
  const out = new Array(texts.length);
  for (let i = 0; i < texts.length; i += 5) {
    await Promise.all(
      texts.slice(i, i + 5).map(async (text, j) => {
        const res = await ai.models.embedContent({
          model: EMBEDDING_MODEL,
          contents: text,
          config: { outputDimensionality: EMBEDDING_DIM },
        });
        out[i + j] = normalize(res.embeddings[0].values);
      }),
    );
  }
  return out;
}

const generationConfig = (systemInstruction) => ({
  systemInstruction,
  temperature: 0.3,
  maxOutputTokens: 600,
  // Les tokens de réflexion comptent dans maxOutputTokens : niveau bas pour laisser la place à la réponse.
  thinkingConfig: { thinkingLevel: process.env.GEMINI_THINKING_LEVEL || 'LOW' },
});

/** Surcharge passagère du modèle (503) : jusqu'à 2 nouvelles tentatives avant de renoncer. */
async function withRetry(fn) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (err?.status !== 503 || attempt >= 2) throw err;
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
}

/** Réponse complète en un seul appel (plan B si le flux est coupé en cours de route). */
export async function generateOnce({ systemInstruction, contents }) {
  const ai = getClient();
  const res = await withRetry(() =>
    ai.models.generateContent({ model: CHAT_MODEL, contents, config: generationConfig(systemInstruction) }),
  );
  return res.text || '';
}

/** Génère la réponse en streaming : renvoie un itérateur asynchrone de morceaux de texte. */
export async function* generateStream({ systemInstruction, contents }) {
  const ai = getClient();
  const stream = await withRetry(() =>
    ai.models.generateContentStream({ model: CHAT_MODEL, contents, config: generationConfig(systemInstruction) }),
  );
  for await (const chunk of stream) {
    const text = chunk.text;
    if (text) yield text;
  }
}
