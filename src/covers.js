// Couvertures animées des projets sans vidéo : illustrations abstraites (pas de fausses captures),
// en SVG léger animé en CSS (keyframes « cov-* » dans style.css, mises en pause hors écran).

const C = {
  ink: '#0e0c10',
  cream: '#f2ede4',
};

const delay = (s) => `style="animation-delay:${s}s"`;

/* Borne : des visages de satisfaction qui s'allument tour à tour, des barres qui montent */
function rating(a) {
  const faces = [0, 1, 2, 3, 4]
    .map((i) => {
      const cx = 92 + i * 54;
      const k = (i - 2) / 2;
      return `<g class="cov-pop" ${delay(i * 0.45)}>
        <circle cx="${cx}" cy="92" r="20" fill="none" stroke="${a}" stroke-width="2.5"/>
        <circle cx="${cx - 7}" cy="87" r="2.4" fill="${a}"/><circle cx="${cx + 7}" cy="87" r="2.4" fill="${a}"/>
        <path d="M${cx - 9} ${100 - k * 3}Q${cx} ${100 + k * 7} ${cx + 9} ${100 - k * 3}" fill="none" stroke="${a}" stroke-width="2.5" stroke-linecap="round"/>
      </g>`;
    })
    .join('');
  const bars = [46, 30, 62, 40, 74, 56]
    .map((h, i) => `<rect class="cov-grow" ${delay(0.3 + i * 0.15)} x="${96 + i * 36}" y="${220 - h}" width="20" height="${h}" rx="3" fill="${C.cream}" fill-opacity="${0.25 + i * 0.1}"/>`)
    .join('');
  return `${faces}<path d="M80 221h240" stroke="${C.cream}" stroke-opacity=".25"/>${bars}`;
}

/* SONAPIE : un immeuble dont les fenêtres s'allument, des demandes qui arrivent */
function housing(a) {
  const windows = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 4; c++) {
      windows.push(`<rect class="cov-blink" ${delay(((r * 4 + c) * 0.37) % 3.2)} x="${118 + c * 26}" y="${70 + r * 30}" width="16" height="18" rx="2" fill="${a}"/>`);
    }
  }
  const tickets = [0, 1, 2]
    .map((i) => `<g class="cov-slide" ${delay(i * 1.1)}><rect x="250" y="${108 + i * 0}" width="70" height="34" rx="6" fill="${C.cream}" fill-opacity=".92"/><rect x="260" y="118" width="40" height="5" rx="2.5" fill="${C.ink}" fill-opacity=".55"/><rect x="260" y="128" width="26" height="5" rx="2.5" fill="${a}"/></g>`)
    .join('');
  return `<rect x="104" y="52" width="122" height="184" rx="4" fill="none" stroke="${C.cream}" stroke-opacity=".35" stroke-width="2"/>
    <path d="M96 52h138" stroke="${C.cream}" stroke-opacity=".35" stroke-width="2"/>
    ${windows.join('')}${tickets}`;
}

/* SpaceFarm : des courbes de capteurs qui se dessinent, des jauges d'eau */
function sensors(a) {
  const lines = [
    { d: 'M40 150 C70 120 95 160 125 128 S175 92 205 118', c: a },
    { d: 'M40 182 C70 170 92 196 125 172 S172 150 205 168', c: '#4ade80' },
    { d: 'M40 118 C72 112 94 84 125 96 S170 70 205 80', c: C.cream },
  ]
    .map((l, i) => `<path class="cov-draw" ${delay(i * 0.5)} d="${l.d}" fill="none" stroke="${l.c}" stroke-width="3" stroke-linecap="round" pathLength="1"/>`)
    .join('');
  const gauges = [0.72, 0.5, 0.86]
    .map((v, i) => {
      const x = 250 + i * 40;
      return `<rect x="${x}" y="70" width="22" height="140" rx="11" fill="none" stroke="${C.cream}" stroke-opacity=".35" stroke-width="2"/>
        <rect class="cov-fill" x="${x + 4}" y="${74 + 132 * (1 - v)}" width="14" height="${132 * v}" rx="7" fill="${i === 1 ? '#4ade80' : a}" style="transform-origin:${x + 11}px 206px;animation-delay:${i * 0.6}s"/>`;
    })
    .join('');
  return `<path d="M40 210h165M40 60v150" stroke="${C.cream}" stroke-opacity=".2"/>${lines}${gauges}`;
}

/* Hôtel Président : un calendrier où un séjour se réserve, une clé */
function calendar(a) {
  const cells = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 7; c++) {
      const inStay = r === 1 && c >= 2 && c <= 5;
      cells.push(
        `<rect ${inStay ? `class="cov-blink cov-blink--hold" ${delay((c - 2) * 0.35)}` : ''} x="${70 + c * 30}" y="${74 + r * 30}" width="24" height="24" rx="4" fill="${inStay ? a : C.cream}" fill-opacity="${inStay ? 1 : 0.12}"/>`,
      );
    }
  }
  return `${cells.join('')}
    <g class="cov-swing" style="transform-origin:318px 92px">
      <circle cx="318" cy="92" r="16" fill="none" stroke="${a}" stroke-width="5"/>
      <path d="M318 108v70M318 160h14M318 172h10" stroke="${a}" stroke-width="5" stroke-linecap="round"/>
    </g>`;
}

/* E-Justice : des documents qui circulent et se rangent dans des dossiers */
function documents(a) {
  const doc = (i) => `<g class="cov-flow" ${delay(i * 1.2)}>
      <rect x="0" y="0" width="54" height="68" rx="5" fill="${C.cream}"/>
      <rect x="9" y="12" width="34" height="5" rx="2.5" fill="${C.ink}" fill-opacity=".6"/>
      <rect x="9" y="24" width="28" height="4" rx="2" fill="${C.ink}" fill-opacity=".3"/>
      <rect x="9" y="34" width="32" height="4" rx="2" fill="${C.ink}" fill-opacity=".3"/>
      <rect x="9" y="48" width="18" height="6" rx="3" fill="${a}"/>
    </g>`;
  const folders = [0, 1, 2]
    .map((i) => `<path d="M${262 + i * 8} ${150 - i * 22}h28l8 9h44v58h-80z" fill="${a}" fill-opacity="${0.35 + i * 0.25}"/>`)
    .join('');
  return `<path d="M50 180 C120 180 140 90 230 120" fill="none" stroke="${C.cream}" stroke-opacity=".25" stroke-width="2" stroke-dasharray="4 7"/>
    ${folders}${doc(0)}${doc(1)}${doc(2)}`;
}

/* Assistant IA : des passages du profil s'allument et rejoignent une bulle de réponse */
function retrieval(a) {
  const chunks = [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const hit = [1, 3, 4].includes(i);
      return `<rect ${hit ? `class="cov-blink cov-blink--hold" ${delay(i * 0.25)}` : ''} x="48" y="${54 + i * 26}" width="${70 + ((i * 23) % 40)}" height="14" rx="7" fill="${hit ? a : C.cream}" fill-opacity="${hit ? 1 : 0.18}"/>`;
    })
    .join('');
  const links = [1, 3, 4]
    .map((i, k) => `<path class="cov-draw" ${delay(0.6 + k * 0.25)} d="M${130 + ((i * 23) % 40)} ${61 + i * 26} C205 ${61 + i * 26} 200 125 252 125" fill="none" stroke="${a}" stroke-width="2" pathLength="1"/>`)
    .join('');
  return `${chunks}${links}
    <rect x="252" y="86" width="104" height="78" rx="16" fill="${C.cream}"/>
    <path d="M262 164l-8 14 20-14z" fill="${C.cream}"/>
    <rect class="cov-type" ${delay(1.2)} x="266" y="102" width="74" height="7" rx="3.5" fill="${C.ink}" fill-opacity=".7"/>
    <rect class="cov-type" ${delay(1.5)} x="266" y="118" width="60" height="7" rx="3.5" fill="${C.ink}" fill-opacity=".45"/>
    <rect class="cov-type" ${delay(1.8)} x="266" y="134" width="68" height="7" rx="3.5" fill="${C.ink}" fill-opacity=".45"/>`;
}

const COVERS = { rating, housing, sensors, calendar, documents, retrieval };

/** SVG de la couverture animée d'un projet (chaîne vide si aucune) */
export function cover(project) {
  const draw = COVERS[project.illustration];
  if (!draw) return '';
  return `<svg class="cover" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${draw(project.accent || '#7c5cff')}</svg>`;
}
