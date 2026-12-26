// Génération du CV en PDF côté navigateur (pdfmake), à partir de src/data/cv.js.
// Une seule colonne de vrai texte, dans l'ordre de lecture : lisible par les logiciels de tri (ATS).
import pdfMake from 'pdfmake';
import inter400 from '@fontsource/inter/files/inter-latin-400-normal.woff?url';
import inter700 from '@fontsource/inter/files/inter-latin-700-normal.woff?url';
import { COLORS as C, contactLines, sections } from './shared.js';

const MM = 72 / 25.4;
const PAGE_W = 595.28;
const MARGIN = { x: 14 * MM, top: 10 * MM, bottom: 7 * MM };
const INNER = PAGE_W - 2 * MARGIN.x;
const PHOTO = 28 * MM;
const BASE = 9.6; // taille du texte (pt)

const abs = (url) => new URL(url, window.location.href).href;
pdfMake.setFonts({
  Inter: { normal: abs(inter400), bold: abs(inter700), italics: abs(inter400), bolditalics: abs(inter700) },
});
// Ne télécharge que des ressources du site lui-même
pdfMake.setUrlAccessPolicy((url) => url.startsWith(`${window.location.origin}/`));

/** Photo recadrée en rond sur fond blanc */
async function roundPhoto(src, px = 420) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, px, px);
  ctx.beginPath();
  ctx.arc(px / 2, px / 2, px / 2, 0, Math.PI * 2);
  ctx.clip();
  const scale = Math.max(px / img.naturalWidth, px / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.drawImage(img, (px - w) / 2, (px - h) / 2, w, h);
  return canvas.toDataURL('image/jpeg', 0.92);
}

function buildDocument(cv, { photo, k, onPageCount }) {
  const size = BASE * k;
  const id = cv.identity;
  const list = (items) => ({ ul: items, margin: [2, 0, 0, 0] });

  const header = [
    { text: id.name, bold: true, fontSize: size * 2.1, lineHeight: 1 },
    { text: id.title, bold: true, fontSize: size * 1.2, color: C.accent, margin: [0, size * 0.25, 0, 0] },
    ...(id.search ? [{ text: id.search }] : []),
    ...contactLines(cv.contact).map((line, i) => ({
      text: line.flatMap((c, n) => [...(n ? [{ text: ' | ' }] : []), { text: c.text, link: c.href }]),
      color: C.muted,
      margin: [0, i ? 0 : size * 0.3, 0, 0],
    })),
  ];

  const body = sections(cv).flatMap((s) => [
    { text: s.title, bold: true, fontSize: size * 1.13, color: C.accent, margin: [0, size * 0.72, 0, 0] },
    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: INNER, y2: 0, lineWidth: 0.6, lineColor: C.line }], margin: [0, 0, 0, size * 0.28] },
    ...(s.text ? [{ text: s.text }] : []),
    ...(s.list ? [list(s.list.map((l) => ({ text: [{ text: l.label, bold: true }, l.text] })))] : []),
    ...(s.entries || []).flatMap((e, i) => [
      { text: e.title, bold: true, margin: [0, i ? size * 0.35 : 0, 0, 0] },
      { text: e.org, color: C.muted },
      ...(e.bullets.length ? [list(e.bullets)] : []),
    ]),
  ]);

  return {
    pageSize: 'A4',
    pageMargins: [MARGIN.x, MARGIN.top, MARGIN.x, MARGIN.bottom],
    language: 'fr-FR',
    displayTitle: true,
    info: { title: `CV ${id.name}, ${id.title}`, author: id.name, subject: 'Curriculum vitae' },
    // Sert uniquement à connaître le nombre de pages produites
    footer: (currentPage, pageCount) => {
      onPageCount(pageCount);
      return null;
    },
    defaultStyle: { font: 'Inter', fontSize: size, lineHeight: 1.07, color: C.ink },
    content: [
      ...header,
      ...body,
      // Placée à la fin du flux pour ne pas couper le texte
      ...(photo ? [{ image: photo, width: PHOTO, height: PHOTO, absolutePosition: { x: PAGE_W - MARGIN.x - PHOTO, y: 7 * MM } }] : []),
    ],
  };
}

export async function downloadCvPdf(cv) {
  const photo = cv.identity.photo ? await roundPhoto(cv.identity.photo).catch(() => null) : null;

  // Réduit légèrement la taille du texte tant que le CV dépasse une page
  let k = 1;
  let pdf;
  for (let attempt = 0; attempt < 10; attempt++) {
    let pages = 0;
    pdf = pdfMake.createPdf(buildDocument(cv, { photo, k, onPageCount: (n) => (pages = n) }));
    await pdf.getBuffer();
    if (pages <= 1) break;
    k = Math.round((k - 0.02) * 100) / 100;
  }

  await pdf.download(cv.pdfFileName || 'CV.pdf');
}
