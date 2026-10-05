// Page /cv : rendu du CV depuis src/data/cv.js (aucune dépendance au portfolio ni à Three.js).
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './cv.css';
import { cv } from '../data/cv.js';
import { contactItems, esc, filled, iconSvg, splitDates } from './shared.js';

const sheet = document.querySelector('[data-cv]');

/* ------------------------------------------------------------------ */
/* Rendu                                                               */
/* ------------------------------------------------------------------ */

const sideBlock = (cls, title, body) =>
  `<section class="cv-block ${cls}"><h2 class="side-title">${esc(title)}</h2>${body}</section>`;

const mainSection = (cls, title, body) =>
  `<section class="cv-section ${cls}"><h2 class="main-title">${esc(title)}</h2>${body}</section>`;

// Deux lignes sur la feuille A4 ; sur mobile le <br> est masqué et l'espace reste
const dates = (value) => splitDates(value).map(esc).join(' <br />');

function entry({ dates: when, title, org, location, bullets, tech, text }) {
  const list = filled(bullets);
  return `
    <article class="entry">
      <p class="entry-dates">${dates(when)}</p>
      <div class="entry-body">
        <h3 class="entry-role">${esc(title)}</h3>
        ${org ? `<p class="entry-org"><span class="org">${esc(org)}</span>${location ? `, ${esc(location)}` : ''}</p>` : ''}
        ${text ? `<p class="entry-desc">${esc(text)}</p>` : ''}
        ${list.length ? `<ul class="entry-bullets">${list.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
        ${tech ? `<p class="entry-tech"><strong>Technologies :</strong> ${esc(tech)}</p>` : ''}
      </div>
    </article>`;
}

function renderSide() {
  const contacts = contactItems(cv.contact || {});
  const skills = filled(cv.skills).filter((g) => filled(g.items).length);
  const languages = filled(cv.languages);
  const interests = filled(cv.interests);

  return `
    ${cv.identity.photo ? '<div class="cv-photo-wrap" data-photo-wrap><div class="cv-photo"></div></div>' : ''}
    ${contacts.length ? sideBlock('cv-contact', 'Contact', `<ul class="contact-list">${contacts
      .map((c) => {
        const label = `<span class="sr-only">${esc(c.label)} : </span>`;
        const value = c.href
          ? `<a href="${esc(c.href)}"${c.external ? ' target="_blank" rel="noopener"' : ''}>${esc(c.text)}</a>`
          : `<span>${esc(c.text)}</span>`;
        return `<li>${iconSvg(c.icon)}<span>${label}${value}</span></li>`;
      })
      .join('')}</ul>`) : ''}
    ${skills.length ? sideBlock('cv-skills', 'Compétences', skills
      .map((g) => `<div class="skill-group"><h3>${esc(g.group)}</h3><p>${filled(g.items).map(esc).join(' · ')}</p></div>`)
      .join('')) : ''}
    ${languages.length ? sideBlock('cv-langs', 'Langues', `<ul class="lang-list">${languages
      .map((l) => `<li><strong>${esc(l.name)}</strong>${l.level ? ` <span>— ${esc(l.level)}</span>` : ''}</li>`)
      .join('')}</ul>`) : ''}
    ${interests.length ? sideBlock('cv-interests', "Centres d'intérêt", `<ul class="interest-list">${interests
      .map((i) => `<li>${esc(i)}</li>`)
      .join('')}</ul>`) : ''}`;
}

function renderMain() {
  const id = cv.identity;
  const experience = filled(cv.experience);
  const education = filled(cv.education);
  const projects = filled(cv.projects);

  return `
    <header class="cv-identity">
      <h1 class="cv-name">${esc(id.name)}</h1>
      ${id.fullName ? `<p class="cv-fullname">${esc(id.fullName)}</p>` : ''}
      ${id.title ? `<p class="cv-title">${esc(id.title)}</p>` : ''}
      ${id.search ? `<p class="cv-search">${esc(id.search)}</p>` : ''}
    </header>
    ${cv.profile ? mainSection('cv-profile', 'Profil', `<p>${esc(cv.profile)}</p>`) : ''}
    ${experience.length ? mainSection('cv-xp', 'Expériences professionnelles', experience
      .map((e) => entry({ dates: e.dates, title: e.role, org: e.company, location: e.location, bullets: e.bullets, tech: e.tech }))
      .join('')) : ''}
    ${education.length ? mainSection('cv-edu', 'Formation', education
      .map((e) => entry({ dates: e.dates, title: e.degree, org: e.school, location: e.location, bullets: e.bullets }))
      .join('')) : ''}
    ${projects.length ? mainSection('cv-projects', 'Projets', projects
      .map((p) => entry({ dates: p.type, title: p.name, text: p.description, tech: p.tech }))
      .join('')) : ''}`;
}

sheet.innerHTML = `<aside class="cv-side" aria-label="Coordonnées et compétences">${renderSide()}</aside><main class="cv-main">${renderMain()}</main>`;

/* ------------------------------------------------------------------ */
/* Une seule page A4 : réduit le texte tant qu'une colonne déborde     */
/* (mesuré sur la mise en page A4, même sur mobile)                    */
/* ------------------------------------------------------------------ */

function fitToPage() {
  const root = document.documentElement;
  const cols = sheet.querySelectorAll('.cv-side, .cv-main');
  const overflows = () => [...cols].some((col) => col.scrollHeight > col.clientHeight + 1);

  root.classList.add('force-a4');
  let fit = 1;
  sheet.style.setProperty('--fit', '1');
  while (overflows() && fit > 0.7) {
    fit = Math.round((fit - 0.02) * 100) / 100;
    sheet.style.setProperty('--fit', String(fit));
  }
  root.classList.remove('force-a4');
}

/* ------------------------------------------------------------------ */
/* Photo : insérée seulement si elle se charge (jamais d'image cassée) */
/* ------------------------------------------------------------------ */

function setupPhoto() {
  const wrap = sheet.querySelector('[data-photo-wrap]');
  if (!wrap) {
    sheet.classList.add('no-photo');
    return;
  }
  const img = new Image();
  img.alt = `Photo de ${cv.identity.name}`;
  img.decoding = 'async';
  img.onload = () => {
    wrap.querySelector('.cv-photo').append(img);
    fitToPage();
  };
  img.onerror = () => {
    wrap.remove();
    sheet.classList.add('no-photo');
    fitToPage();
  };
  img.src = cv.identity.photo;
}

setupPhoto();
fitToPage();
document.fonts?.ready.then(fitToPage);
window.addEventListener('beforeprint', fitToPage);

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
