// Page /cv : rendu du CV depuis src/data/cv.js (aucune dépendance au portfolio ni à Three.js).
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './cv.css';
import { cv } from '../data/cv.js';
import { contactLines, sections } from './shared.js';

/* ------------------------------------------------------------------ */
/* Rendu                                                               */
/* ------------------------------------------------------------------ */

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const contact = contactLines(cv.contact)
  .map((line) => line.map((c) => (c.href ? `<a href="${esc(c.href)}">${esc(c.text)}</a>` : esc(c.text))).join(' | '))
  .join('<br />');

const bullets = (items) => (items.length ? `<ul>${items.map((b) => `<li>${b}</li>`).join('')}</ul>` : '');

const section = (s) => `
  <section>
    <h2>${esc(s.title)}</h2>
    ${s.text ? `<p>${esc(s.text)}</p>` : ''}
    ${s.list ? bullets(s.list.map((l) => `<b>${esc(l.label)}</b>${esc(l.text)}`)) : ''}
    ${(s.entries || [])
      .map((e) => `<article class="entry"><h3>${esc(e.title)}</h3><p class="entry-org">${esc(e.org)}</p>${bullets(e.bullets.map(esc))}</article>`)
      .join('')}
  </section>`;

const id = cv.identity;
document.querySelector('[data-cv]').innerHTML = `
  <header>
    ${id.photo ? `<img class="cv-photo" src="${esc(id.photo)}" alt="Photo de ${esc(id.name)}" width="600" height="600" />` : ''}
    <h1 class="cv-name">${esc(id.name)}</h1>
    <p class="cv-title">${esc(id.title)}</p>
    ${id.search ? `<p>${esc(id.search)}</p>` : ''}
    <p class="cv-contact">${contact}</p>
  </header>
  ${sections(cv).map(section).join('')}`;

// Photo absente : jamais d'image cassée
document.querySelector('.cv-photo')?.addEventListener('error', (e) => e.target.remove());

/* ------------------------------------------------------------------ */
/* Téléchargement PDF (pdfmake chargé à la demande)                    */
/* ------------------------------------------------------------------ */

const button = document.querySelector('[data-download]');
const label = button.querySelector('[data-download-label]');
let pdfModule = null;
const loadPdfModule = () => (pdfModule ??= import('./pdf.js'));

// Préchargement discret dès que l'utilisateur s'approche du bouton
button.addEventListener('pointerenter', loadPdfModule, { once: true });
button.addEventListener('focus', loadPdfModule, { once: true });

button.addEventListener('click', async () => {
  if (button.getAttribute('aria-busy') === 'true') return;
  button.setAttribute('aria-busy', 'true');
  label.textContent = 'Génération…';
  try {
    const { downloadCvPdf } = await loadPdfModule();
    await downloadCvPdf(cv);
  } catch (error) {
    // Repli : impression du navigateur (Enregistrer au format PDF)
    console.error('Génération du PDF impossible :', error);
    pdfModule = null;
    window.print();
  } finally {
    button.removeAttribute('aria-busy');
    label.textContent = 'Télécharger en PDF';
  }
});
