// Génération du CV en PDF côté navigateur (pdfmake), à partir de src/data/cv.js.
// Même mise en page que la page HTML : colonne bleue à gauche dessinée en fond,
// texte réel et sélectionnable (lisible par les ATS), une seule page A4.
import pdfMake from 'pdfmake';
import inter400 from '@fontsource/inter/files/inter-latin-400-normal.woff?url';
import inter600 from '@fontsource/inter/files/inter-latin-600-normal.woff?url';
import inter700 from '@fontsource/inter/files/inter-latin-700-normal.woff?url';
import { PALETTE as C, contactItems, filled, iconSvg, splitDates } from './shared.js';

/* ------------------------------------------------------------------ */
/* Dimensions (points PDF) — mêmes proportions que cv.css              */
/* ------------------------------------------------------------------ */

const MM = 72 / 25.4;
const PAGE_W = 595.28;
const PAGE_H = 841.89;
const SIDE_W = PAGE_W * 0.33;
const SIDE_PAD_X = 7 * MM;
const SIDE_PAD_TOP = 9 * MM;
const SIDE_INNER = SIDE_W - 2 * SIDE_PAD_X;
const MAIN = { left: SIDE_W + 9 * MM, top: 10 * MM, right: 9 * MM, bottom: 8 * MM };
const MAIN_INNER = PAGE_W - MAIN.left - MAIN.right;
const DATE_COL = 24 * MM;
const DATE_GAP = 3.5 * MM;
const BASE = 8.8; // taille de base du texte (pt), comme .cv { font-size: 8.8pt }

/* ------------------------------------------------------------------ */
/* Polices : Inter (fichiers locaux, embarqués et sous-ensemblés)      */
/* ------------------------------------------------------------------ */

const abs = (url) => new URL(url, window.location.href).href;
pdfMake.setFonts({
  Inter: { normal: abs(inter400), bold: abs(inter600), italics: abs(inter400), bolditalics: abs(inter600) },
  InterHeavy: { normal: abs(inter700), bold: abs(inter700), italics: abs(inter700), bolditalics: abs(inter700) },
});
// Ne télécharge que des ressources du site lui-même
pdfMake.setUrlAccessPolicy((url) => url.startsWith(`${window.location.origin}/`));

/* Largeur d'un texte en pt (pour les traits fins à droite des titres) */
const measureCtx = document.createElement('canvas').getContext('2d');
function textWidth(text, size, weight) {
  measureCtx.font = `${weight} ${size}pt Inter`;
  return measureCtx.measureText(text).width * 0.75;
}

/* ------------------------------------------------------------------ */
/* Photo ronde : recadrée sur un canvas, coins de la couleur du fond   */
/* ------------------------------------------------------------------ */

async function roundPhoto(src, px = 420) {
  const img = new Image();
  img.src = src;
  await img.decode();

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext('2d');
  const r = px / 2;
  const ring = px * (0.8 / 34); // bordure de 0,8 mm sur 34 mm, comme en CSS

  ctx.fillStyle = C.side;
  ctx.fillRect(0, 0, px, px);
  ctx.save();
  ctx.beginPath();
  ctx.arc(r, r, r, 0, Math.PI * 2);
  ctx.clip();
  const scale = Math.max(px / img.naturalWidth, px / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.drawImage(img, (px - w) / 2, (px - h) / 2, w, h);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(r, r, r - ring / 2, 0, Math.PI * 2);
  ctx.lineWidth = ring;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.stroke();

  return canvas.toDataURL('image/jpeg', 0.92);
}

/* ------------------------------------------------------------------ */
/* Briques de mise en page                                             */
/* ------------------------------------------------------------------ */

/** Titre suivi d'un trait fin jusqu'au bord de la colonne.
 *  Le trait est un bloc détaché (relativePosition) : il ne prend pas de place
 *  et le titre garde toute la largeur, donc il ne passe jamais à la ligne. */
function titleWithLine(text, { size, weight, color, lineColor, width, gap, marginTop, marginBottom }) {
  const lineStart = Math.min(width, textWidth(text, size, weight) + gap);
  const y = size * 0.6; // milieu des capitales
  return {
    stack: [
      {
        canvas: [{ type: 'line', x1: lineStart, y1: y, x2: width, y2: y, lineWidth: 0.25 * MM, lineColor }],
        relativePosition: { x: 0, y: 0 },
      },
      { text, fontSize: size, bold: weight >= 600, color, lineHeight: 1 },
    ],
    margin: [0, marginTop, 0, marginBottom],
  };
}

function buildSide(cv, photo, k) {
  const size = BASE * k;
  const titleSize = size * 1.3;
  const side = [];
  let first = true;

  const title = (text) => {
    const node = titleWithLine(text, {
      size: titleSize,
      weight: 400,
      color: C.sideText,
      lineColor: C.sideLine,
      width: SIDE_INNER,
      gap: 2.5 * MM,
      marginTop: first ? 0 : titleSize * 1.5,
      marginBottom: titleSize * 0.7,
    });
    first = false;
    return node;
  };

  if (photo) {
    side.push({ image: photo, width: 34 * MM, height: 34 * MM, alignment: 'center', margin: [0, 0, 0, 2 * MM] });
    first = false;
  }

  const contacts = contactItems(cv.contact || {});
  if (contacts.length) {
    const fs = size * 0.9;
    side.push(title('Contact'));
    contacts.forEach((c, i) => {
      side.push({
        columns: [
          { width: 3.3 * MM, svg: iconSvg(c.icon, C.sideText), margin: [0, fs * 0.05, 0, 0] },
          { width: '*', text: c.text, link: c.href, color: C.sideText, fontSize: fs, lineHeight: 1.08 },
        ],
        columnGap: 2.2 * MM,
        margin: [0, i ? fs * 0.55 : 0, 0, 0],
      });
    });
  }

  const skills = filled(cv.skills).filter((g) => filled(g.items).length);
  if (skills.length) {
    side.push(title('Compétences'));
    skills.forEach((g, i) => {
      side.push({
        stack: [
          { text: g.group, bold: true, fontSize: size * 0.92, color: C.sideText, lineHeight: 1.08 },
          {
            text: filled(g.items).join(' · '),
            fontSize: size * 0.88,
            color: C.sideMuted,
            lineHeight: 1.17,
            margin: [0, size * 0.88 * 0.1, 0, 0],
          },
        ],
        margin: [0, i ? size * 0.6 : 0, 0, 0],
      });
    });
  }

  const languages = filled(cv.languages);
  if (languages.length) {
    const fs = size * 0.9;
    side.push(title('Langues'));
    languages.forEach((l, i) => {
      side.push({
        text: [
          { text: l.name, bold: true, color: C.sideText },
          ...(l.level ? [{ text: ` — ${l.level}`, color: C.sideMuted }] : []),
        ],
        fontSize: fs,
        margin: [0, i ? fs * 0.3 : 0, 0, 0],
      });
    });
  }

  const interests = filled(cv.interests);
  if (interests.length) {
    const fs = size * 0.9;
    side.push(title("Centres d'intérêt"));
    side.push({
      ul: interests.map((text, i) => ({ text, margin: [0, i ? fs * 0.3 : 0, 0, 0] })),
      type: 'square',
      markerColor: C.sideText,
      color: C.sideText,
      fontSize: fs,
    });
  }

  // Placée après la partie droite dans le flux : le nom est lu en premier par les ATS
  return {
    absolutePosition: { x: SIDE_PAD_X, y: SIDE_PAD_TOP },
    columns: [{ width: SIDE_INNER, stack: side }, { width: '*', text: '' }],
  };
}

function buildEntry({ when, title, org, location, text, bullets, tech }, size, isFirst) {
  const list = filled(bullets);
  const body = [{ text: title, bold: true, fontSize: size * 1.02, color: C.ink, lineHeight: 1.08 }];
  if (org) {
    body.push({
      text: [{ text: org, bold: true, color: C.accent }, ...(location ? [{ text: `, ${location}`, color: C.muted }] : [])],
      fontSize: size * 0.95,
    });
  }
  if (text) body.push({ text, fontSize: size * 0.95, lineHeight: 1.16, margin: [0, size * 0.1, 0, 0] });
  if (list.length) {
    const fs = size * 0.95;
    body.push({
      ul: list.map((b, i) => ({ text: b, margin: [0, i ? fs * 0.15 : 0, 0, 0] })),
      markerColor: C.accent,
      fontSize: fs,
      lineHeight: 1.16,
      margin: [0, size * 0.25, 0, 0],
    });
  }
  if (tech) {
    body.push({
      text: [{ text: 'Technologies : ', bold: true, color: C.ink }, { text: tech, color: C.muted }],
      fontSize: size * 0.9,
      margin: [0, size * 0.9 * 0.3, 0, 0],
    });
  }

  return {
    columns: [
      { width: DATE_COL, text: splitDates(when).join('\n'), bold: true, fontSize: size * 0.84, color: C.ink, lineHeight: 1.12 },
      { width: '*', stack: body },
    ],
    columnGap: DATE_GAP,
    margin: [0, isFirst ? 0 : size * 0.8, 0, 0],
  };
}

function buildMain(cv, k) {
  const size = BASE * k;
  const id = cv.identity;
  const main = [];
  const nameSize = size * 2.75;

  const section = (title, nodes) => {
    const titleSize = size * 1.28;
    main.push(
      titleWithLine(title, {
        size: titleSize,
        weight: 600,
        color: C.ink,
        lineColor: C.line,
        width: MAIN_INNER,
        gap: 3 * MM,
        marginTop: titleSize * 1.25,
        marginBottom: titleSize * 0.6,
      }),
      ...nodes,
    );
  };

  main.push({ text: id.name, font: 'InterHeavy', fontSize: nameSize, color: C.ink, lineHeight: 0.87, characterSpacing: -0.015 * nameSize });
  if (id.fullName) main.push({ text: id.fullName, fontSize: size * 0.95, color: C.muted, margin: [0, size * 0.95 * 0.3, 0, 0] });
  if (id.title) main.push({ text: id.title, bold: true, fontSize: size * 1.25, color: C.side, margin: [0, size * 1.25 * 0.45, 0, 0] });
  if (id.search) main.push({ text: id.search, bold: true, fontSize: size * 0.95, color: C.accent, margin: [0, size * 0.95 * 0.3, 0, 0] });

  if (cv.profile) section('Profil', [{ text: cv.profile, lineHeight: 1.2 }]);

  const experience = filled(cv.experience);
  if (experience.length) {
    section('Expériences professionnelles', experience.map((e, i) =>
      buildEntry({ when: e.dates, title: e.role, org: e.company, location: e.location, bullets: e.bullets, tech: e.tech }, size, i === 0)));
  }

  const education = filled(cv.education);
  if (education.length) {
    section('Formation', education.map((e, i) =>
      buildEntry({ when: e.dates, title: e.degree, org: e.school, location: e.location, bullets: e.bullets }, size, i === 0)));
  }

  const projects = filled(cv.projects);
  if (projects.length) {
    section('Projets', projects.map((p, i) =>
      buildEntry({ when: p.type, title: p.name, text: p.description, tech: p.tech }, size, i === 0)));
  }

  return main;
}

function buildDocument(cv, { photo, k, onPageCount }) {
  const keywords = filled(cv.skills).flatMap((g) => filled(g.items)).join(', ');
  return {
    pageSize: 'A4',
    pageMargins: [MAIN.left, MAIN.top, MAIN.right, MAIN.bottom],
    language: 'fr-FR',
    displayTitle: true,
    info: {
      title: `CV — ${cv.identity.name}${cv.identity.title ? ` — ${cv.identity.title}` : ''}`,
      author: cv.identity.name,
      subject: 'Curriculum vitae',
      keywords,
    },
    background: () => ({
      canvas: [
        { type: 'rect', x: 0, y: 0, w: SIDE_W, h: PAGE_H, color: C.side },
        { type: 'rect', x: SIDE_W, y: 0, w: PAGE_W - SIDE_W, h: PAGE_H, color: C.main },
      ],
    }),
    // Sert uniquement à connaître le nombre de pages produites
    footer: (currentPage, pageCount) => {
      onPageCount(pageCount);
      return null;
    },
    defaultStyle: { font: 'Inter', fontSize: BASE * k, lineHeight: 1.14, color: C.ink },
    content: [...buildMain(cv, k), buildSide(cv, photo, k)],
  };
}

/* ------------------------------------------------------------------ */
/* Export                                                              */
/* ------------------------------------------------------------------ */

export async function downloadCvPdf(cv) {
  // Les polices doivent être prêtes pour mesurer les titres
  await Promise.all(['400', '600', '700'].map((w) => document.fonts.load(`${w} 12pt Inter`)));
  const photo = cv.identity.photo ? await roundPhoto(cv.identity.photo).catch(() => null) : null;

  // Réduit légèrement la taille du texte tant que le CV dépasse une page
  let k = 1;
  let pdf;
  for (let attempt = 0; attempt < 10; attempt++) {
    let pages = 0;
    pdf = pdfMake.createPdf(buildDocument(cv, { photo, k, onPageCount: (n) => (pages = n) }));
    await pdf.getBuffer();
    if (pages <= 1) break;
    k = Math.round((k - 0.03) * 100) / 100;
  }

  await pdf.download(cv.pdfFileName || 'CV.pdf');
}
