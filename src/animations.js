import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sceneState } from './scene.js';

gsap.registerPlugin(ScrollTrigger);

const SECTIONS = ['hero', 'about', 'skills', 'work', 'contact'];

// Activité du personnage par section (clips GLB « Idle », « Typing », « Waving »)
const ACTIVITY = { hero: 'idle', about: 'idle', skills: 'typing', work: 'idle', contact: 'waving' };

/* Plans caméra / personnage pour chaque section */
// La pièce est ouverte côté caméra et à droite : les rotations restent dans cet angle
const DESKTOP = {
  // La petite pièce à droite, le texte à gauche
  hero: { camX: 0, camY: 1.95, camZ: 7.2, lookX: 0, lookY: 0.85, lookZ: 0, shiftX: 0.4, shiftY: 0.02, rigRotY: -0.5, rigScale: 1, rigX: 0, swivel: 0, attention: 0.85 },
  // Gros plan sur le visage, personnage à gauche, texte à droite
  about: { camX: 0.3, camY: 1.72, camZ: 2.3, lookX: 0, lookY: 1.5, lookZ: 0, shiftX: -0.46, shiftY: 0.02, rigRotY: -0.45, rigScale: 1, rigX: 0, swivel: 0.15, attention: 1 },
  // En train de taper, à droite, de trois quarts (on voit l'écran)
  skills: { camX: 0.4, camY: 2.1, camZ: 6.4, lookX: 0, lookY: 0.95, lookZ: 0, shiftX: 0.42, shiftY: 0.02, rigRotY: -0.3, rigScale: 1, rigX: 0, swivel: 0, attention: 0.2 },
  // Petit, en haut à droite (à côté du titre), pour laisser la place aux projets
  work: { camX: 0, camY: 1.8, camZ: 9.4, lookX: 0, lookY: 0.85, lookZ: 0, shiftX: 0.66, shiftY: 0.52, rigRotY: -0.55, rigScale: 0.7, rigX: 0, swivel: 0, attention: 0.85 },
  // Pendant la liste des projets, la pièce sort par le haut (la colonne « Stack » reste lisible)
  workAway: { camX: 0, camY: 1.8, camZ: 9.4, lookX: 0, lookY: 0.85, lookZ: 0, shiftX: 0.66, shiftY: 1.5, rigRotY: -0.55, rigScale: 0.7, rigX: 0, swivel: 0, attention: 0.85 },
  // À droite du texte, face caméra, salut de la main
  contact: { camX: 0, camY: 1.7, camZ: 7.4, lookX: 0, lookY: 0.9, lookZ: 0, shiftX: 0.5, shiftY: 0.1, rigRotY: -0.45, rigScale: 1, rigX: 0, swivel: 0.55, attention: 1 },
};

// Mobile : la pièce occupe le haut de l'écran, le texte passe dessous
const MOBILE = {
  hero: { ...DESKTOP.hero, camZ: 9.6, shiftX: 0, shiftY: 0.5 },
  about: { ...DESKTOP.about, camY: 1.55, camZ: 6.2, lookY: 1.2, shiftX: 0, shiftY: 0.55 },
  skills: { ...DESKTOP.skills, camZ: 9.4, shiftX: 0, shiftY: 0.52 },
  work: { ...DESKTOP.work, camZ: 11, shiftX: 0, shiftY: 0.62, rigScale: 0.8 },
  workAway: { ...DESKTOP.work, camZ: 11, shiftX: 0, shiftY: 1.6, rigScale: 0.8 },
  contact: { ...DESKTOP.contact, camZ: 9.4, shiftX: 0, shiftY: 0.52 },
};

/* ------------------------------------------------------------------ */
/* Découpage du texte (lettres ou mots) pour les révélations            */
/* ------------------------------------------------------------------ */

function splitText(el, mode) {
  if (el.dataset.splitDone) return el.querySelectorAll('.split-inner');
  el.dataset.splitDone = '1';

  // Copie lisible par les lecteurs d'écran, version découpée masquée
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = el.textContent.replace(/\s+/g, ' ').trim();

  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        for (const token of child.textContent.split(/(\s+)/)) {
          if (!token) continue;
          if (/^\s+$/.test(token)) {
            frag.appendChild(document.createTextNode(' '));
            continue;
          }
          const word = document.createElement('span');
          word.className = 'split-word';
          if (mode === 'chars') {
            for (const ch of token) {
              const mask = document.createElement('span');
              mask.className = 'split-mask';
              const inner = document.createElement('span');
              inner.className = 'split-inner';
              inner.textContent = ch;
              mask.appendChild(inner);
              word.appendChild(mask);
            }
          } else {
            word.classList.add('split-mask');
            const inner = document.createElement('span');
            inner.className = 'split-inner';
            inner.textContent = token;
            word.appendChild(inner);
          }
          frag.appendChild(word);
        }
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        walk(child);
      }
    }
  };

  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  visual.className = 'split-visual';
  while (el.firstChild) visual.appendChild(el.firstChild);
  walk(visual);
  el.append(sr, visual);
  return el.querySelectorAll('.split-inner');
}

function revealTween(el, extra = {}) {
  const mode = el.dataset.reveal;
  if (mode === 'fade') {
    return gsap.fromTo(el, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', ...extra });
  }
  const parts = splitText(el, mode);
  return gsap.fromTo(
    parts,
    { yPercent: 110, opacity: 0 },
    {
      yPercent: 0,
      opacity: 1,
      duration: mode === 'chars' ? 0.75 : 0.65,
      ease: 'power4.out',
      stagger: mode === 'chars' ? 0.016 : 0.008,
      ...extra,
    },
  );
}

/* ------------------------------------------------------------------ */
/* Initialisation                                                       */
/* ------------------------------------------------------------------ */

export function initAnimations({ scene, reducedMotion = false }) {
  const mm = gsap.matchMedia();

  /* Caméra + personnage pilotés par le scroll */
  mm.add({ mobile: '(max-width: 768px)', desktop: '(min-width: 769px)' }, (ctx) => {
    const S = ctx.conditions.mobile ? MOBILE : DESKTOP;
    gsap.set(sceneState, S.hero);

    // Étapes successives : [état, élément déclencheur, début, fin]
    const steps = [
      ['about', '#about', 'top 90%', 'top 10%'],
      ['skills', '#skills', 'top 90%', 'top 10%'],
      ['work', '#work', 'top 90%', 'top 10%'],
      ['workAway', '.work__grid', 'top 45%', 'top -15%'],
      ['contact', '#contact', 'top 90%', 'top 10%'],
    ];
    let prev = 'hero';
    for (const [name, trigger, start, end] of steps) {
      gsap.fromTo(sceneState, { ...S[prev] }, {
        ...S[name],
        ease: 'power2.inOut',
        immediateRender: false,
        scrollTrigger: { trigger, start, end, scrub: reducedMotion ? true : 1 },
      });
      prev = name;
    }
  });

  /* Activité du personnage selon la section visible */
  for (const id of SECTIONS) {
    ScrollTrigger.create({
      trigger: `#${id}`,
      start: 'top center',
      end: 'bottom center',
      onToggle: (self) => self.isActive && scene.setActivity(ACTIVITY[id]),
    });
  }

  /* Compteurs */
  document.querySelectorAll('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count || el.textContent) || 0;
    if (reducedMotion) {
      el.textContent = target;
      return;
    }
    const obj = { v: 0 };
    el.textContent = '0';
    gsap.to(obj, {
      v: target,
      duration: 1.6,
      ease: 'power2.out',
      onUpdate: () => (el.textContent = Math.round(obj.v)),
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });

  /* Révélations de texte au scroll */
  if (!reducedMotion) {
    document.querySelectorAll('[data-reveal]:not([data-intro])').forEach((el) => {
      revealTween(el, {
        scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' },
      });
    });
    // État initial masqué de l'intro du hero (jouée après le chargement)
    document.querySelectorAll('[data-intro]').forEach((el) => {
      if (el.dataset.reveal === 'fade') gsap.set(el, { autoAlpha: 0, y: 40 });
      else gsap.set(splitText(el, el.dataset.reveal), { yPercent: 110, opacity: 0 });
    });
    gsap.set(['.scroll-hint', '.note', '.annotation__text'], { autoAlpha: 0 });
  }

  /* Cartes projets : apparition décalée */
  const cards = gsap.utils.toArray('.project-card');
  if (cards.length && !reducedMotion) {
    gsap.set(cards, { autoAlpha: 0, y: 60 });
    ScrollTrigger.batch(cards, {
      start: 'top 90%',
      onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, overwrite: true }),
    });
  }

  return {
    /** Animation d'entrée du hero, lancée quand l'écran de chargement disparaît */
    playIntro() {
      if (reducedMotion) return;
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      document.querySelectorAll('[data-intro]').forEach((el, i) => {
        tl.add(revealTween(el), i === 0 ? 0 : '-=0.6');
      });
      tl.fromTo('.note', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.14, ease: 'power3.out' }, '-=0.5');
      tl.to('.annotation__text', { autoAlpha: 1, duration: 0.5 }, '-=0.4');
      tl.to('.scroll-hint', { autoAlpha: 1, duration: 0.8 }, '-=0.3');
      return tl;
    },
    refresh: () => ScrollTrigger.refresh(),
  };
}
