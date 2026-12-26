import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { projects } from './data/projects.js';
import { cv } from './data/cv.js';
import { site, socials } from './data/site.js';
import { cover } from './covers.js';

gsap.registerPlugin(ScrollTrigger);

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const isExternal = (href) => /^https?:/.test(href);
const linkAttrs = (href) => (isExternal(href) ? ' target="_blank" rel="noopener"' : '');
const pad = (n) => String(n).padStart(2, '0');

/* ------------------------------------------------------------------ */
/* Vidéos : seulement celles présentes dans public/videos au build      */
/* ------------------------------------------------------------------ */

const VIDEOS = typeof __VIDEOS__ !== 'undefined' ? __VIDEOS__ : [];
const videoInfo = (id) => VIDEOS.find((v) => v.id === id);
const projectMedia = (p) => (p.media || []).filter((m) => videoInfo(m.id));

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = !!navigator.connection?.saveData;
// Mouvements réduits ou économie de données : on n'affiche que l'image d'aperçu
const posterOnly = reducedMotion || saveData;

const poster = (id) => `/videos/${id}-poster.jpg`;
const sources = (id) => {
  const v = videoInfo(id);
  return [
    v?.webm && { src: `/videos/${id}.webm`, type: 'video/webm' },
    v?.mp4 && { src: `/videos/${id}.mp4`, type: 'video/mp4' },
  ].filter(Boolean);
};

/** Média d'une carte ou de la modale : vidéo(s) si disponibles, sinon couverture animée */
function mediaMarkup(p, { modal = false } = {}) {
  const media = projectMedia(p);
  if (!media.length) return cover(p);
  const first = media[0];
  const switcher =
    media.length > 1
      ? `<div class="media-switch" role="group" aria-label="Choisir la vidéo">${media
          .map((m, i) => `<button type="button" data-media-index="${i}" aria-pressed="${i === 0}">${esc(m.label)}</button>`)
          .join('')}</div>`
      : '';
  if (posterOnly && !modal) {
    return `<img class="media-video" src="${poster(first.id)}" alt="Aperçu vidéo : ${esc(p.title)}" loading="lazy" data-media-poster />${switcher}`;
  }
  // Aperçu et sources renseignés seulement à l'approche de l'écran (data-poster / data-src)
  return `<video class="media-video" muted playsinline preload="none"${modal ? ' controls' : ''}${media.length > 1 ? '' : ' loop'}
      data-poster="${poster(first.id)}" aria-label="Vidéo de présentation : ${esc(p.title)}">
      ${sources(first.id).map((s) => `<source data-src="${s.src}" type="${s.type}" />`).join('')}
    </video>${switcher}`;
}

/** Affiche le média n° index (alternance entre plusieurs vidéos) */
function showMedia(box, p, index, { play = true } = {}) {
  const media = projectMedia(p);
  const i = index % media.length;
  const m = media[i];
  if (!m) return;
  box.dataset.mediaIndex = String(i);
  box.querySelectorAll('[data-media-index]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.mediaIndex) === i)));
  const img = box.querySelector('[data-media-poster]');
  if (img) {
    img.src = poster(m.id);
    return;
  }
  const video = box.querySelector('video');
  if (!video) return;
  video.dataset.ready = '1';
  video.poster = poster(m.id);
  video.replaceChildren(...sources(m.id).map((s) => Object.assign(document.createElement('source'), s)));
  video.load();
  if (play) video.play().catch(() => {});
}

/** Rien n'est chargé avant l'approche ; lecture seulement quand la vidéo est visible */
function initVideos(root) {
  const videos = [...root.querySelectorAll('video.media-video')];
  if (!videos.length) return;

  const prepare = (video) => {
    if (video.dataset.ready) return;
    video.dataset.ready = '1';
    video.poster = video.dataset.poster;
    video.querySelectorAll('source[data-src]').forEach((s) => (s.src = s.dataset.src));
    video.load();
  };

  const near = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        prepare(e.target);
        near.unobserve(e.target);
      }),
    { rootMargin: '300px 0px' },
  );
  const visible = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          prepare(e.target);
          e.target.play().catch(() => {});
        } else e.target.pause();
      }),
    { threshold: 0.5 },
  );
  videos.forEach((v) => {
    near.observe(v);
    visible.observe(v);
  });
}

/* ------------------------------------------------------------------ */
/* Stack technique : uniquement ce qui figure dans projects.js          */
/* ------------------------------------------------------------------ */

const STACK_GROUPS = [
  ['Interface', ['JavaScript', 'TypeScript', 'React', 'Vite', 'Tailwind CSS', 'Framer Motion', 'shadcn/ui', 'Chart.js', 'Recharts', 'MapLibre', 'PWA']],
  ['Serveur & données', ['Node.js', 'Express', 'Python', 'FastAPI', 'MySQL', 'PostgreSQL', 'Supabase', 'Prisma', 'Socket.IO', 'JWT', 'Zod', 'Multer', 'Cloudinary', 'API Brevo', 'API OpenAgenda', 'API AniList', 'API DeepL', 'Upstash Redis', 'Vercel Functions']],
  ['IA', ['Gemini API', 'RAG', 'Embeddings']],
  ['IoT & outillage', ['MQTT', 'Mosquitto', 'ESP32', 'Docker', 'Tests automatisés']],
];

function stackCounts() {
  const counts = new Map();
  for (const p of projects) for (const t of new Set(p.stack)) counts.set(t, (counts.get(t) || 0) + 1);
  return counts;
}

/* ------------------------------------------------------------------ */
/* Rendu du contenu dynamique                                           */
/* ------------------------------------------------------------------ */

export function renderContent() {
  // Colonne des réseaux
  document.querySelector('[data-socials]').innerHTML = socials
    .map((s) => `<li><a href="${esc(s.href)}"${linkAttrs(s.href)} aria-label="${esc(s.label)}" title="${esc(s.label)}">${s.icon}</a></li>`)
    .join('');

  // Liens de la section contact
  const links = [
    { label: 'WhatsApp', href: site.whatsapp },
    { label: 'GitHub', href: site.github },
    { label: 'LinkedIn', href: site.linkedin },
    { label: 'Mon CV', href: site.cv },
  ].filter((l) => l.href);
  document.querySelector('[data-contact-links]').innerHTML = links
    .map((l) => `<a class="link link--arrow" href="${esc(l.href)}"${linkAttrs(l.href)}>${esc(l.label)}</a>`)
    .join('');

  // Chiffres : tous tirés des données
  const hotels = (projects.find((p) => p.id === 'borne-satisfaction')?.media || []).length;
  const stats = [
    [projects.length, 'projets conçus et développés'],
    [cv.experience.length, 'stages en entreprise, en Côte d’Ivoire'],
    [hotels, 'hôtels équipés de ma borne de satisfaction'],
  ].filter(([n]) => n > 0);
  document.querySelector('[data-stats]').innerHTML = stats
    .map(([n, label]) => `<li class="stat"><span class="stat__value">${pad(n)}</span><span class="stat__label">${esc(label)}</span></li>`)
    .join('');

  // « Ce que je fais » : deux domaines, technologies issues du CV
  const group = (name) => cv.skills.find((g) => g.group === name)?.items || [];
  const domains = [
    {
      id: 'skill-web',
      title: 'Applications web & mobile',
      text: "De l'interface à la base de données : front-end React, API Node.js, temps réel, puis mise en production.",
      items: [...group('Web & Mobile'), ...group('Bases de données'), ...group('Outils & méthodes')],
    },
    {
      id: 'skill-ai',
      title: 'Intelligence artificielle',
      text: "Des assistants qui répondent à partir de vrais documents (RAG), de l'analyse de données, de l'automatisation. Intégrés à des produits, pas en démo isolée.",
      items: [...new Set([...group('IA & Données'), 'Gemini API', 'RAG', 'Embeddings'])],
    },
  ];
  document.querySelector('[data-skills]').innerHTML = domains
    .map(
      (d, i) => `
      <article class="skill-card${i === 0 ? ' is-open' : ''}" data-reveal="fade">
        <h3 class="skill-card__heading">
          <button class="skill-card__toggle" type="button" aria-expanded="${i === 0}" aria-controls="${d.id}">
            <span class="skill-card__num">${String.fromCharCode(97 + i)}.</span>
            <span class="skill-card__label">${esc(d.title)}</span>
            <span class="skill-card__count" data-skill-count></span>
            <span class="skill-card__icon" aria-hidden="true"></span>
          </button>
        </h3>
        <div class="skill-card__panel" id="${d.id}">
          <div class="skill-card__inner">
            <p>${esc(d.text)}</p>
            <ul class="tags">${d.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          </div>
        </div>
      </article>`,
    )
    .join('');

  renderCounts();

  document.querySelector('[data-projects]').innerHTML = projects.map(cardMarkup).join('');
  initProjectMedia(document.querySelector('[data-projects]'));
}

/** Nombre de projets et stack technique : recalculés quand un projet arrive de GitHub */
function renderCounts() {
  document.querySelectorAll('[data-projects-count]').forEach((el) => (el.textContent = projects.length));
  document.querySelector('[data-stats] .stat__value').textContent = pad(projects.length);
  document.querySelector('[data-work-intro]').textContent =
    `${projects.length} projets, du besoin de départ au code. Cliquez sur un projet pour lire le détail.`;

  // Stack technique (colonne à côté des projets)
  const counts = stackCounts();
  const known = new Set(STACK_GROUPS.flatMap(([, list]) => list));
  const groups = [...STACK_GROUPS, ['Autres', [...counts.keys()].filter((t) => !known.has(t))]];
  document.querySelector('[data-stack]').innerHTML = groups
    .map(([name, list]) => {
      const items = list.filter((t) => counts.has(t)).sort((a, b) => counts.get(b) - counts.get(a));
      if (!items.length) return '';
      return `<div class="stack__group"><h4>${esc(name)}</h4><ul>${items
        .map((t) => `<li><span>${esc(t)}</span><span class="stack__count" aria-label="${counts.get(t)} projet(s)">${counts.get(t)}</span></li>`)
        .join('')}</ul></div>`;
    })
    .join('');
}

// Tailles volontairement différentes
const SIZES = ['xl', 'tall', 'md', 'md', 'wide', 'narrow'];

function cardMarkup(p, i) {
  const [c1, c2] = p.colors || ['#7c5cff', '#16131a'];
  return `
      <article class="project-card project-card--${SIZES[i] || 'md'}" data-project-card="${esc(p.id)}" style="--c1:${esc(c1)};--c2:${esc(c2)};--pa:${esc(p.accent || '#7c5cff')}">
        <div class="project-card__media" data-media-box>${mediaMarkup(p)}</div>
        <div class="project-card__body">
          <p class="project-card__meta"><span class="project-card__num">${pad(i + 1)}</span><span>${esc(p.category || '')}</span>${p.team ? '<span class="project-card__team">en équipe</span>' : ''}</p>
          <h3 class="project-card__title"><button class="project-card__open" type="button" data-project="${esc(p.id)}" aria-haspopup="dialog">${esc(p.title)}</button></h3>
          <p class="project-card__subtitle">${esc(p.subtitle)}</p>
          ${p.stack.length ? `<p class="project-card__stack">${p.stack.slice(0, 4).map(esc).join(' · ')}</p>` : ''}
        </div>
      </article>`;
}

/* ------------------------------------------------------------------ */
/* Projets venus de GitHub (topic « portfolio ») : /api/projets         */
/* ------------------------------------------------------------------ */

const GITHUB_LOOKS = [
  { accent: '#8b9cff', colors: ['#3730a3', '#0f1024'] },
  { accent: '#34d399', colors: ['#047857', '#061a14'] },
  { accent: '#fb923c', colors: ['#9a3412', '#1d0f08'] },
  { accent: '#f9a8d4', colors: ['#9d174d', '#210a16'] },
];

/**
 * Ajoute à la suite les dépôts GitHub qui ne sont pas déjà décrits à la main dans projects.js.
 * Renvoie les cartes créées. En cas de souci (API absente, hors ligne), la page reste telle quelle.
 */
export async function loadGithubProjects() {
  try {
    const res = await fetch('/api/projets');
    if (!res.ok) return [];
    const { projects: remote } = await res.json();
    const known = new Set(projects.map((p) => (p.repo || p.id).toLowerCase()));
    const added = remote
      .filter((p) => !known.has(p.repo.toLowerCase()))
      .map((p, i) => ({ ...p, id: `github-${p.repo}`, illustration: 'branches', ...GITHUB_LOOKS[i % GITHUB_LOOKS.length] }));
    if (!added.length) return [];

    const first = projects.length;
    projects.push(...added);
    const batch = document.createElement('div');
    batch.innerHTML = added.map((p, i) => cardMarkup(p, first + i)).join('');
    initProjectMedia(batch);
    const cards = [...batch.children];
    document.querySelector('[data-projects]').append(...cards);
    renderCounts();
    return cards;
  } catch {
    return [];
  }
}

/** Cartes : vidéos différées, alternance multi-vidéo, couvertures animées seulement à l'écran */
function initProjectMedia(root) {
  initVideos(root);

  root.querySelectorAll('[data-project-card]').forEach((card) => {
    const p = projects.find((x) => x.id === card.dataset.projectCard);
    const box = card.querySelector('[data-media-box]');
    if (projectMedia(p).length < 2) return;
    box.querySelectorAll('[data-media-index]').forEach((b) =>
      b.addEventListener('click', () => showMedia(box, p, Number(b.dataset.mediaIndex))),
    );
    const next = () => showMedia(box, p, Number(box.dataset.mediaIndex || 0) + 1);
    const video = box.querySelector('video');
    if (video) video.addEventListener('ended', next);
    else if (!reducedMotion) setInterval(next, 6000);
  });

  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.classList.toggle('is-playing', e.isIntersecting)),
    { threshold: 0.15 },
  );
  root.querySelectorAll('.cover').forEach((c) => io.observe(c));
}

/* ------------------------------------------------------------------ */
/* Modale projet                                                        */
/* ------------------------------------------------------------------ */

export function initModal({ onOpen = () => {}, onClose = () => {} } = {}) {
  const dialog = document.getElementById('project-modal');
  const content = dialog.querySelector('[data-modal-content]');
  let opener = null;

  const open = (id) => {
    const p = projects.find((x) => x.id === id);
    if (!p) return;
    const i = projects.indexOf(p);
    const [c1, c2] = p.colors || ['#7c5cff', '#16131a'];
    content.innerHTML = `
      <div class="modal__media" data-media-box style="--c1:${esc(c1)};--c2:${esc(c2)};--pa:${esc(p.accent || '#7c5cff')}">${mediaMarkup(p, { modal: true })}</div>
      <div class="modal__body">
        <p class="modal__meta"><span>${pad(i + 1)}</span><span>${esc(p.category || '')}</span>${p.team ? '<span>en équipe</span>' : ''}</p>
        <h2 class="modal__title" id="modal-title">${esc(p.title)}</h2>
        <p class="modal__subtitle">${esc(p.subtitle)}</p>
        ${p.description && p.description !== p.subtitle ? `<p class="modal__desc">${esc(p.description)}</p>` : ''}
        <div class="modal__grid">
          ${p.features.length ? `<div>
            <h3 class="modal__h">Fonctionnalités clés</h3>
            <ul class="modal__features">${p.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
          </div>` : ''}
          <div>
            ${p.role ? `<h3 class="modal__h">Mon rôle</h3>
            <p class="modal__role">${esc(p.role)}</p>` : ''}
            ${p.stack.length ? `<h3 class="modal__h">Stack technique</h3>
            <ul class="tags">${p.stack.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
          </div>
        </div>
        ${p.demoUrl ? `<a class="btn modal__demo" href="${esc(p.demoUrl)}" target="_blank" rel="noopener">Voir la démo</a>` : ''}
        ${p.repoUrl ? `<a class="btn modal__demo" href="${esc(p.repoUrl)}" target="_blank" rel="noopener">Voir le code</a>` : ''}
      </div>
    `;
    dialog.showModal();
    dialog.querySelector('.modal__inner').scrollTop = 0;
    document.documentElement.classList.add('modal-open');

    // Vidéo en grand (avec contrôles) ; lecture automatique sauf mouvements réduits / économie de données
    const box = content.querySelector('[data-media-box]');
    const video = box.querySelector('video');
    if (video) {
      video.poster = video.dataset.poster;
      video.querySelectorAll('source[data-src]').forEach((s) => (s.src = s.dataset.src));
      video.load();
      if (!posterOnly) video.play().catch(() => {});
      const next = () => showMedia(box, p, Number(box.dataset.mediaIndex || 0) + 1, { play: !posterOnly });
      if (projectMedia(p).length > 1) video.addEventListener('ended', next);
    }
    box.querySelectorAll('[data-media-index]').forEach((b) =>
      b.addEventListener('click', () => showMedia(box, p, Number(b.dataset.mediaIndex), { play: !posterOnly })),
    );
    box.querySelector('.cover')?.classList.add('is-playing');
    onOpen();
  };

  dialog.addEventListener('close', () => {
    content.querySelectorAll('video').forEach((v) => v.pause());
    document.documentElement.classList.remove('modal-open');
    onClose();
    opener?.focus();
  });
  dialog.querySelector('[data-modal-close]').addEventListener('click', () => dialog.close());
  // Clic sur le fond = fermeture
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  // Toute la carte est cliquable ; le bouton du titre reste la cible clavier
  document.querySelector('[data-projects]').addEventListener('click', (e) => {
    if (e.target.closest('[data-media-index]')) return; // sélecteur de vidéo
    const card = e.target.closest('[data-project-card]');
    if (!card) return;
    opener = card.querySelector('[data-project]');
    open(card.dataset.projectCard);
  });
}

/* ------------------------------------------------------------------ */
/* Accordéon « Ce que je fais »                                         */
/* ------------------------------------------------------------------ */

export function initAccordion() {
  const cards = [...document.querySelectorAll('.skill-card')];
  cards.forEach((card) => {
    const counter = card.querySelector('[data-skill-count]');
    if (counter) counter.textContent = `${card.querySelectorAll('.tags li').length} outils`;

    const btn = card.querySelector('.skill-card__toggle');
    btn.addEventListener('click', () => {
      const willOpen = btn.getAttribute('aria-expanded') !== 'true';
      cards.forEach((c) => {
        const openIt = c === card ? willOpen : false;
        c.querySelector('.skill-card__toggle').setAttribute('aria-expanded', String(openIt));
        c.classList.toggle('is-open', openIt);
      });
      // La hauteur de la page change : on recalcule les déclencheurs après la transition
      setTimeout(() => ScrollTrigger.refresh(), 600);
    });
  });
}

/* ------------------------------------------------------------------ */
/* Copie de l'e-mail                                                    */
/* ------------------------------------------------------------------ */

export function initCopyEmail() {
  const btn = document.querySelector('[data-copy-email]');
  const label = btn.querySelector('[data-copy-label]');
  const status = document.querySelector('[data-copy-status]');
  let timer;

  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(site.email);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = site.email;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    label.textContent = 'Copié !';
    status.textContent = 'Adresse e-mail copiée';
    btn.classList.add('is-copied');
    clearTimeout(timer);
    timer = setTimeout(() => {
      label.textContent = 'Copier';
      status.textContent = '';
      btn.classList.remove('is-copied');
    }, 2000);
  });
}

/* ------------------------------------------------------------------ */
/* Menu burger (mobile)                                                 */
/* ------------------------------------------------------------------ */

export function initBurger() {
  const burger = document.querySelector('.burger');
  const menu = document.getElementById('nav-menu');
  const setOpen = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    document.documentElement.classList.toggle('menu-open', open);
  };
  burger.addEventListener('click', () => setOpen(burger.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => e.target.closest('a') && setOpen(false));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && setOpen(false));
  return { close: () => setOpen(false) };
}

/* ------------------------------------------------------------------ */
/* Navigation : lien actif, fond au défilement, barre de progression    */
/* ------------------------------------------------------------------ */

export function initNavState() {
  const nav = document.querySelector('.nav');
  const bar = document.querySelector('.progress span');
  const links = [...document.querySelectorAll('[data-nav-link]')];

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      if (bar) bar.style.transform = `scaleX(${self.progress})`;
      nav.classList.toggle('is-scrolled', self.scroll() > 40);
    },
  });

  // Le bouton CV flottant s'efface dans la section contact (qui a déjà un lien vers le CV)
  const cvBtn = document.querySelector('.cv-btn');
  const contact = document.getElementById('contact');
  if (cvBtn && contact) {
    ScrollTrigger.create({
      trigger: contact,
      start: 'top 55%',
      end: 'bottom top',
      onToggle: (self) => cvBtn.classList.toggle('is-hidden', self.isActive),
    });
  }

  links.forEach((link) => {
    const section = document.getElementById(link.dataset.navLink);
    if (!section) return;
    ScrollTrigger.create({
      trigger: section,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => {
        link.classList.toggle('is-active', self.isActive);
        if (self.isActive) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      },
    });
  });
}

/* ------------------------------------------------------------------ */
/* Curseur personnalisé                                                 */
/* ------------------------------------------------------------------ */

export function initCursor() {
  const el = document.querySelector('.cursor');
  document.documentElement.classList.add('has-cursor');
  const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const target = { ...pos };
  let visible = false;

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    target.x = e.clientX;
    target.y = e.clientY;
    if (!visible) {
      visible = true;
      pos.x = target.x;
      pos.y = target.y;
      el.classList.add('is-visible');
    }
  });
  document.addEventListener('pointerleave', () => {
    visible = false;
    el.classList.remove('is-visible');
  });

  const hoverSel = 'a, button, [role="button"], [data-project-card]';
  document.addEventListener('pointerover', (e) => {
    if (e.target.closest(hoverSel)) el.classList.add('is-hover');
  });
  document.addEventListener('pointerout', (e) => {
    if (e.target.closest(hoverSel) && !e.relatedTarget?.closest?.(hoverSel)) el.classList.remove('is-hover');
  });
  window.addEventListener('pointerdown', () => el.classList.add('is-down'));
  window.addEventListener('pointerup', () => el.classList.remove('is-down'));

  // Suivi avec un léger retard
  gsap.ticker.add((_, dt) => {
    const k = 1 - Math.pow(1 - 0.22, dt / 16.67);
    pos.x += (target.x - pos.x) * k;
    pos.y += (target.y - pos.y) * k;
    el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
  });
}

/* ------------------------------------------------------------------ */
/* Légère inclinaison des cartes au survol                              */
/* ------------------------------------------------------------------ */

export function initTilt(cards = document.querySelectorAll('.project-card')) {
  cards.forEach((card) => {
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3.out' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3.out' });
    gsap.set(card, { transformPerspective: 1400 });
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      rx(-((e.clientY - r.top) / r.height - 0.5) * 3);
      ry(((e.clientX - r.left) / r.width - 0.5) * 4);
    });
    card.addEventListener('pointerleave', () => {
      rx(0);
      ry(0);
    });
  });
}
