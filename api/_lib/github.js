// Projets publiés sur GitHub : dépôts publics de KKEJ1960 qui portent le topic « portfolio ».
// Utilisé par /api/projets (cartes du site) et par /api/chat (contexte de l'assistant).
import { z } from 'zod';

export const GITHUB_USER = 'KKEJ1960';
export const TOPIC = 'portfolio';
const MAX_PROJECTS = 12;
const TTL = 60 * 60 * 1000; // 1 h
const TIMEOUT = 4000;

const text = (max) => z.string().trim().min(1).max(max);

// Fichier facultatif « portfolio.json » à la racine d'un dépôt : complète ou remplace les infos GitHub.
// Un champ invalide est ignoré, sans bloquer les autres.
const Details = z.object({
  titre: text(80).optional().catch(undefined),
  accroche: text(160).optional().catch(undefined),
  description: text(1200).optional().catch(undefined),
  categorie: text(60).optional().catch(undefined),
  role: text(400).optional().catch(undefined),
  fonctionnalites: z.array(text(200)).max(8).optional().catch(undefined),
  technologies: z.array(text(40)).max(16).optional().catch(undefined),
  ordre: z.number().optional().catch(undefined),
});

const headers = () => ({
  Accept: 'application/vnd.github+json',
  'User-Agent': 'portfolio-site',
  // Facultatif : augmente la limite d'appels de GitHub. Reste côté serveur.
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
});

const httpsUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
};

const NAMES = {
  api: 'API', css: 'CSS', docker: 'Docker', express: 'Express', fastapi: 'FastAPI', html: 'HTML', javascript: 'JavaScript',
  mongodb: 'MongoDB', mysql: 'MySQL', nextjs: 'Next.js', nodejs: 'Node.js', numpy: 'NumPy', pandas: 'Pandas', postgresql: 'PostgreSQL',
  prisma: 'Prisma', pwa: 'PWA', python: 'Python', pytorch: 'PyTorch', react: 'React', redis: 'Redis', 'scikit-learn': 'scikit-learn',
  sql: 'SQL', streamlit: 'Streamlit', supabase: 'Supabase', tailwindcss: 'Tailwind CSS', tensorflow: 'TensorFlow',
  typescript: 'TypeScript', vite: 'Vite',
};
const techName = (topic) => NAMES[topic.toLowerCase()] || topic;
const titleFromRepo = (name) => {
  const words = name.replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** Dépôts à afficher : topic « portfolio », publics, ni copies (forks) ni archivés. */
export const selectRepos = (repos) =>
  repos
    .filter((r) => r.topics?.includes(TOPIC) && !r.fork && !r.archived && !r.private)
    .slice(0, MAX_PROJECTS);

export function toProject(repo, raw) {
  const parsed = Details.safeParse(raw);
  const d = parsed.success ? parsed.data : {};
  const topics = repo.topics.filter((t) => t !== TOPIC).map(techName);
  return {
    repo: repo.name,
    title: d.titre || titleFromRepo(repo.name),
    subtitle: d.accroche || repo.description || 'Projet publié sur GitHub',
    description: d.description || repo.description || '',
    category: d.categorie || 'Projet GitHub',
    features: d.fonctionnalites || [],
    role: d.role || '',
    stack: d.technologies || [...new Set([repo.language, ...topics].filter(Boolean))].slice(0, 12),
    repoUrl: httpsUrl(repo.html_url),
    demoUrl: httpsUrl(repo.homepage),
    updatedAt: repo.pushed_at,
    order: d.ordre ?? 1000,
  };
}

async function fetchDetails(repo) {
  try {
    const res = await fetch(`https://raw.githubusercontent.com/${GITHUB_USER}/${encodeURIComponent(repo.name)}/HEAD/portfolio.json`, {
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!res.ok) return null; // fichier absent : cas normal
    return JSON.parse((await res.text()).slice(0, 20_000));
  } catch {
    return null; // fichier mal écrit ou GitHub lent : on garde les infos du dépôt
  }
}

let cache = { at: 0, projects: null };

/** Liste des projets GitHub (gardée 1 h en mémoire). Lève une erreur si GitHub ne répond pas et que rien n'est en mémoire. */
export async function githubProjects() {
  if (cache.projects && Date.now() - cache.at < TTL) return cache.projects;
  try {
    const res = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`, {
      headers: headers(),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!res.ok) throw new Error(`GitHub a répondu ${res.status}`);
    const repos = selectRepos(await res.json());
    const projects = await Promise.all(repos.map(async (r) => toProject(r, await fetchDetails(r))));
    projects.sort((a, b) => a.order - b.order || b.updatedAt.localeCompare(a.updatedAt));
    cache = { at: Date.now(), projects };
    return projects;
  } catch (err) {
    if (cache.projects) return cache.projects;
    throw err;
  }
}

/** Les mêmes projets en morceaux de texte pour l'assistant. Jamais d'erreur : sans GitHub, liste vide. */
export async function githubChunks(knownRepos = []) {
  const known = new Set(knownRepos.map((r) => r.toLowerCase()));
  const projects = await githubProjects().catch(() => []);
  return projects
    .filter((p) => !known.has(p.repo.toLowerCase()))
    .map((p) => ({
      source: 'GitHub',
      title: `Projet : ${p.title}`,
      text: [p.subtitle, p.description !== p.subtitle && p.description, p.stack.length && `Stack : ${p.stack.join(', ')}.`, `Code : ${p.repoUrl}`]
        .filter(Boolean)
        .join('\n'),
    }));
}
