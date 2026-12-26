import './style.css';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initScene } from './scene.js';
import { initAnimations } from './animations.js';
import { initChat } from './chat.js';
import {
  renderContent,
  loadGithubProjects,
  initModal,
  initAccordion,
  initCopyEmail,
  initBurger,
  initCursor,
  initTilt,
  initNavState,
} from './ui.js';

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const isMobile = window.matchMedia('(max-width: 768px)').matches || !finePointer;

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

/* Contenu */
renderContent();
initAccordion();
initCopyEmail();
const burger = initBurger();

/* Smooth scroll (désactivé si mouvements réduits) */
let lenis = null;
if (!reducedMotion) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop(); // bloqué pendant le chargement
}

function scrollToTarget(selector) {
  const target = document.querySelector(selector);
  if (!target) return;
  if (lenis) lenis.scrollTo(target, { duration: 1.6 });
  else target.scrollIntoView({ behavior: 'auto' });
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-scroll-to]');
  if (!link) return;
  const hash = link.getAttribute('href');
  if (!hash || !hash.startsWith('#')) return;
  e.preventDefault();
  burger.close();
  scrollToTarget(hash);
  history.replaceState(null, '', hash);
});

/* Modale (le scroll de la page est suspendu pendant l'ouverture) */
initModal({ onOpen: () => lenis?.stop(), onClose: () => lenis?.start() });

/* Curseur + tilt : uniquement avec une souris */
if (finePointer && !reducedMotion) {
  initCursor();
  initTilt();
}

/* Projets publiés sur GitHub : ajoutés après l'affichage, sans bloquer la page */
loadGithubProjects().then((cards) => {
  if (!cards.length) return;
  if (finePointer && !reducedMotion) initTilt(cards);
  ScrollTrigger.refresh(); // la page est plus haute
});

/* Écran de chargement */
const loaderEl = document.getElementById('loader');
const pctEl = document.getElementById('loader-pct');
const barEl = document.getElementById('loader-bar');
const progress = { shown: 0, target: 0 };
const setPct = (v) => {
  pctEl.textContent = Math.round(v * 100);
  barEl.style.transform = `scaleX(${v})`;
};

let sceneReady = false;

const scene = initScene({
  canvas: document.getElementById('webgl'),
  isMobile,
  reducedMotion,
  onProgress: (p) => (progress.target = Math.max(progress.target, p * 0.9)),
  onReady: () => (sceneReady = true),
});

// Le pourcentage avance aussi pendant le chargement des polices
// … sans jamais attendre plus de 700 ms (réseau mobile lent)
const fontsReady = Promise.race([
  document.fonts ? document.fonts.ready : Promise.resolve(),
  new Promise((r) => setTimeout(r, 700)),
]);
fontsReady.then(() => (progress.target = Math.max(progress.target, sceneReady ? 1 : 0.5)));

const animations = initAnimations({ scene, reducedMotion });
initChat({ scene, lenis });
initNavState();

function hideLoader() {
  progress.target = 1;
  gsap.to(progress, {
    shown: 1,
    duration: reducedMotion ? 0.01 : 0.15,
    onUpdate: () => setPct(progress.shown),
    onComplete: () => {
      // Le contenu apparaît pendant le fondu de l'écran de chargement (et non après)
      lenis?.start();
      ScrollTrigger.refresh();
      animations.playIntro();
      gsap.to(loaderEl, {
        autoAlpha: 0,
        duration: reducedMotion ? 0.01 : 0.45,
        ease: 'power2.out',
        onComplete: () => loaderEl.remove(),
      });
    },
  });
}

const loaderTick = () => {
  if (sceneReady) progress.target = Math.max(progress.target, 0.95);
  progress.shown += (progress.target - progress.shown) * 0.25;
  setPct(progress.shown);
  if (sceneReady && progress.shown > 0.9) {
    gsap.ticker.remove(loaderTick);
    fontsReady.then(hideLoader);
  }
};
gsap.ticker.add(loaderTick);

/* ------------------------------------------------------------------ */
/* Suivi du regard : souris sur ordinateur, doigt sur téléphone        */
/* (même comportement partout : le personnage regarde le pointeur)     */
/* ------------------------------------------------------------------ */

const follow = (x, y) => scene.setPointer(x, y);
window.addEventListener('pointermove', (e) => follow(e.clientX, e.clientY), { passive: true });
window.addEventListener('pointerdown', (e) => follow(e.clientX, e.clientY), { passive: true });
// Pendant un défilement tactile, le navigateur n'envoie plus de pointermove : on écoute aussi touchmove
const followTouch = (e) => {
  const t = e.touches[0];
  if (t) follow(t.clientX, t.clientY);
};
window.addEventListener('touchstart', followTouch, { passive: true });
window.addEventListener('touchmove', followTouch, { passive: true });

/* L'annotation « c'est moi » suit la tête de l'avatar tant que l'accueil est visible */
const annotation = document.querySelector('.annotation');
if (annotation) {
  gsap.ticker.add(() => {
    const y = window.scrollY;
    // Elle s'efface dès qu'on quitte l'accueil (la tête part ailleurs)
    const fade = Math.max(0, 1 - y / (window.innerHeight * 0.25));
    annotation.style.opacity = String(fade);
    if (!fade) return;
    const head = scene.getHeadScreen();
    if (!head || (!head.x && !head.y)) return;
    const mobile = window.innerWidth <= 768;
    // Texte en haut à gauche de la tête, flèche qui descend vers elle
    const x = head.x - (mobile ? 118 : 170);
    const top = head.y + y - (mobile ? 104 : 150);
    annotation.style.transform = `translate3d(${Math.max(8, x)}px, ${Math.max(70, top)}px, 0)`;
  });
  annotation.style.top = '0';
  annotation.style.left = '0';
}

/* Recalcul des déclencheurs une fois les polices chargées (hauteurs de texte) */
fontsReady.then(() => ScrollTrigger.refresh());
