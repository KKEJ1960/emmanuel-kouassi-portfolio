// npm run build:knowledge
// Découpe le profil (CV, projets, knowledge-extra.md) en morceaux thématiques, calcule leurs embeddings
// Gemini et écrit api/_data/knowledge.json. Lancé automatiquement avant `npm run build`.
// Sans GEMINI_API_KEY : conserve le knowledge.json existant (ou l'écrit sans vecteurs) au lieu de planter.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { cv } from '../src/data/cv.js';
import { projects } from '../src/data/projects.js';

const OUT = new URL('../api/_data/knowledge.json', import.meta.url);
const EXTRA = new URL('../src/data/knowledge-extra.md', import.meta.url);

// Variables d'environnement locales (.env, .env.local) si présentes
for (const file of ['../.env', '../.env.local']) {
  const url = new URL(file, import.meta.url);
  if (!existsSync(url)) continue;
  for (const line of readFileSync(url, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const list = (items) => (items || []).filter(Boolean).map((t) => `- ${t}`).join('\n');
const join = (...parts) => parts.filter(Boolean).join('\n');

/* ---------- Découpage en morceaux ---------- */

function cvChunks() {
  const id = cv.identity;
  const c = cv.contact;
  const chunks = [
    {
      title: 'Profil',
      text: join(
        `${id.name} (nom complet : ${id.fullName}), ${id.title}.`,
        id.search,
        cv.profile,
        'Basé en Île-de-France (France).',
      ),
    },
    {
      title: 'Contact et liens publics',
      text: join(
        `E-mail : ${c.email}`,
        c.github && `GitHub : ${c.github}`,
        c.linkedin && `LinkedIn : ${c.linkedin}`,
        c.portfolio && `Portfolio : ${c.portfolio}`,
        'CV en ligne : /cv',
      ),
    },
    ...cv.experience.map((e) => ({
      title: `Expérience : ${e.role} chez ${e.company}`,
      text: join(`${e.role} chez ${e.company}, ${e.location} (${e.dates}).`, list(e.bullets), e.tech && `Technologies : ${e.tech}`),
    })),
    ...cv.education.map((e) => ({
      title: `Formation : ${e.degree}`,
      text: join(`${e.degree}, ${e.school} (${e.location}), ${e.dates}.`, list(e.bullets)),
    })),
    {
      title: 'Certificats de formation',
      text: list((cv.certificates || []).map((c) => `${c.name}, ${c.detail}`)),
    },
    {
      title: 'Compétences',
      text: cv.skills.map((g) => `${g.group} : ${g.items.join(', ')}`).join('\n'),
    },
    {
      title: "Langues et centres d'intérêt",
      text: join(
        `Langues : ${cv.languages.map((l) => `${l.name} (${l.level})`).join(', ')}.`,
        `Centres d'intérêt : ${cv.interests.join(', ')}.`,
      ),
    },
  ];
  return chunks.map((ch) => ({ ...ch, source: 'cv' }));
}

function projectChunks() {
  return projects.map((p) => ({
    source: 'projets',
    title: `Projet : ${p.title}`,
    text: join(
      `${p.title} : ${p.subtitle}${p.team ? ' (projet en équipe)' : ''}.`,
      p.category && `Catégorie : ${p.category}.`,
      p.description,
      'Fonctionnalités clés :',
      list(p.features),
      `Stack : ${p.stack.join(', ')}.`,
      `Rôle d'Emmanuel : ${p.role}`,
    ),
  }));
}

function extraChunks() {
  if (!existsSync(EXTRA)) return [];
  const md = readFileSync(EXTRA, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  return md
    .split(/^##\s+/m)
    .slice(1)
    .map((section) => {
      const [title, ...rest] = section.split('\n');
      return { source: 'knowledge-extra.md', title: title.trim(), text: rest.join('\n').trim() };
    })
    .filter((ch) => ch.text && !/À COMPLÉTER/i.test(ch.text)); // sections non remplies ignorées
}

const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);

/* ---------- Embeddings ---------- */

async function main() {
  const chunks = [...cvChunks(), ...projectChunks(), ...extraChunks()].map((c, i) => ({
    id: `${c.source}-${i}`,
    ...c,
    hash: hash(`${c.title}\n${c.text}`),
  }));

  const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;

  if (!process.env.GEMINI_API_KEY) {
    if (previous) {
      console.warn('[knowledge] GEMINI_API_KEY absente : knowledge.json existant conservé.');
      return;
    }
    console.warn('[knowledge] GEMINI_API_KEY absente : knowledge.json écrit sans vecteurs (tout le profil sera envoyé).');
    write({ model: null, chunks });
    return;
  }

  const { embed, EMBEDDING_MODEL, EMBEDDING_DIM } = await import('../api/_lib/gemini.js');
  // Réutilise les vecteurs des morceaux inchangés (même texte, même modèle)
  const cache = new Map(
    previous?.model === EMBEDDING_MODEL ? previous.chunks.filter((c) => c.vector).map((c) => [c.hash, c.vector]) : [],
  );
  const todo = chunks.filter((c) => !cache.has(c.hash));
  try {
    if (todo.length) {
      const vectors = await embed(todo.map((c) => `${c.title}\n${c.text}`));
      todo.forEach((c, i) => cache.set(c.hash, vectors[i]));
    }
  } catch (err) {
    console.warn(`[knowledge] Embeddings impossibles (${err?.message || err}) : knowledge.json existant conservé.`);
    if (!previous) write({ model: null, chunks });
    return;
  }
  for (const c of chunks) c.vector = cache.get(c.hash).map((x) => Number(x.toFixed(6)));
  write({ model: EMBEDDING_MODEL, dimensions: EMBEDDING_DIM, generatedAt: new Date().toISOString(), chunks });
  console.log(`[knowledge] ${chunks.length} morceaux (${todo.length} nouveaux embeddings) → api/_data/knowledge.json`);
}

function write(data) {
  mkdirSync(new URL('../api/_data/', import.meta.url), { recursive: true });
  writeFileSync(OUT, `${JSON.stringify(data)}\n`);
}

main().catch((err) => {
  // Ne jamais faire échouer le build du site à cause de la base de connaissances
  console.warn('[knowledge] Erreur ignorée :', err?.message || err);
});
