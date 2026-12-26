// Textes communs à la page HTML du CV et au PDF : les deux affichent exactement la même chose.

export const COLORS = { ink: '#1c1f24', muted: '#4a515b', accent: '#1f4e79', line: '#b9bfc7' };

const prettyUrl = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

export const filled = (list) => (Array.isArray(list) ? list.filter(Boolean) : []);

/** Coordonnées sur deux lignes ; les champs vides sont ignorés. */
export function contactLines(c = {}) {
  const link = (url) => url && { text: prettyUrl(url), href: url };
  return [
    [
      c.city && { text: c.city },
      c.phone && { text: c.phone, href: `tel:${c.phone.replace(/[^\d+]/g, '')}` },
      c.email && { text: c.email, href: `mailto:${c.email}` },
    ],
    [link(c.portfolio), link(c.github), link(c.linkedin)],
  ]
    .map(filled)
    .filter((line) => line.length);
}

/**
 * Sections du CV, dans l'ordre. Trois formes :
 * - { text }    : un paragraphe
 * - { list }    : des puces { label, text }
 * - { entries } : des postes ou diplômes { title, org, bullets }
 * Les dates restent à côté de l'entreprise : alignées à droite, les ATS les détachent du poste.
 */
export function sections(cv) {
  const entry = ({ title, org, location, dates, bullets, tech }) => ({
    title,
    org: `${filled([org, location]).join(', ')} | ${dates}`,
    bullets: [...filled(bullets), ...(tech ? [`Technologies : ${tech}`] : [])],
  });
  return [
    { title: 'Profil', text: cv.profile },
    { title: 'Compétences', list: filled(cv.skills).map((g) => ({ label: g.group, text: ` : ${g.items.join(', ')}` })) },
    {
      title: 'Expérience professionnelle',
      entries: filled(cv.experience).map((e) => entry({ ...e, title: e.role, org: e.company })),
    },
    {
      title: 'Projets',
      list: filled(cv.projects).map((p) => ({
        label: p.name,
        text: `${p.note ? ` (${p.note})` : ''} : ${p.description}${p.tech ? ` ${p.tech}` : ''}`,
      })),
    },
    { title: 'Formation', entries: filled(cv.education).map((e) => entry({ ...e, title: e.degree, org: e.school })) },
    { title: 'Certificats de formation', list: filled(cv.certificates).map((c) => ({ label: c.name, text: `, ${c.detail}` })) },
    { title: 'Langues', text: filled(cv.languages).map((l) => `${l.name} : ${l.level}`).join(' | ') },
  ].filter((s) => s.text || s.list?.length || s.entries?.length);
}
