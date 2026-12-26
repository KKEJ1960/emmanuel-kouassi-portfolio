// POST /api/chat : assistant IA du portfolio (Gemini + RAG), réponse en streaming (Server-Sent Events).
import { z } from 'zod';
import { generateStream, generateOnce } from './_lib/gemini.js';
import { retrieve, fullProfile, formatContext } from './_lib/knowledge.js';
import { githubChunks } from './_lib/github.js';
import { projects } from '../src/data/projects.js';
import { QUESTION_PROMPT, OFFER_PROMPT, buildQuestion, buildOffer } from './_lib/prompt.js';
import { allowRequest } from './_lib/ratelimit.js';
import { isAllowedOrigin, isOwner, visitorKey } from './_lib/security.js';

const LIMIT_MESSAGE =
  'Vous avez atteint la limite de messages. Vous pouvez me contacter directement par email (kouassikacouemmanuel58@gmail.com).';
const ERROR_MESSAGE =
  "L'assistant est momentanément indisponible. Vous pouvez contacter Emmanuel directement par email : kouassikacouemmanuel58@gmail.com";
const MAX_BODY = 20_000; // octets

const Message = z.object({
  role: z.enum(['user', 'model']),
  text: z.string().trim().min(1).max(4000),
});

const Body = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('question'),
    question: z.string().trim().min(1).max(500),
    history: z.array(Message).max(20).default([]),
  }),
  z.object({
    mode: z.literal('offer'),
    offer: z.string().trim().min(30).max(6000),
  }),
]);

const json = (status, data) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

export async function POST(request) {
  // 1. Origine : uniquement le portfolio et localhost
  if (!isAllowedOrigin(request.headers.get('origin'))) return json(403, { error: 'Origine non autorisée.' });

  // 2. Validation de la requête
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json(413, { error: 'Message trop long.' });
  let parsed;
  try {
    parsed = Body.safeParse(JSON.parse(raw));
  } catch {
    return json(400, { error: 'Requête invalide.' });
  }
  if (!parsed.success) {
    return json(400, { error: 'Requête invalide : question (500 caractères max) ou offre (6000 caractères max).' });
  }
  const body = parsed.data;

  // 3. Limites anti-abus
  try {
    const owner = isOwner(request.headers.get('x-owner-code')); // le propriétaire n'est pas limité
    if (!owner && !(await allowRequest(visitorKey(request)))) return json(429, { error: LIMIT_MESSAGE });
  } catch (err) {
    console.error('Rate limit indisponible', err);
    return json(503, { error: ERROR_MESSAGE });
  }

  // 4. Contexte (RAG) + messages
  let systemInstruction;
  let contents;
  try {
    // Projets ajoutés via GitHub (ceux déjà décrits à la main sont exclus)
    const fromGithub = await githubChunks(projects.map((p) => p.repo || p.id));
    if (body.mode === 'offer') {
      systemInstruction = OFFER_PROMPT;
      contents = buildOffer({ offer: body.offer, context: formatContext([...fullProfile(), ...fromGithub]) });
    } else {
      systemInstruction = QUESTION_PROMPT;
      const chunks = await retrieve(body.question, 4);
      contents = buildQuestion({ question: body.question, history: body.history, context: formatContext([...chunks, ...fromGithub]) });
    }
  } catch (err) {
    console.error('Préparation du contexte impossible', err);
    return json(503, { error: ERROR_MESSAGE });
  }

  // 5. Réponse en streaming (SSE)
  const encoder = new TextEncoder();
  const send = (controller, data) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
  const stream = new ReadableStream({
    async start(controller) {
      let sent = false;
      try {
        for await (const text of generateStream({ systemInstruction, contents })) {
          sent = true;
          send(controller, { type: 'delta', text });
        }
        if (!sent) send(controller, { type: 'delta', text: ERROR_MESSAGE });
        send(controller, { type: 'done' });
      } catch (err) {
        // Jamais de détail technique côté visiteur
        console.error('Erreur Gemini', err?.status || '', err?.message || err);
        let recovered = false;
        if (sent) {
          // Flux coupé en cours de route : on régénère la réponse complète et elle remplace le texte tronqué
          try {
            const text = await generateOnce({ systemInstruction, contents });
            if (text) {
              send(controller, { type: 'replace', text });
              send(controller, { type: 'done' });
              recovered = true;
            }
          } catch (retryErr) {
            console.error('Erreur Gemini (plan B)', retryErr?.status || '', retryErr?.message || retryErr);
          }
        }
        if (!recovered) send(controller, { type: 'error', message: ERROR_MESSAGE });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}

export function GET() {
  return json(405, { error: 'Méthode non autorisée.' });
}
