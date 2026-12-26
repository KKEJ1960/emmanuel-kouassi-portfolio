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

/* Findly : deux repères de part et d'autre d'une foule, le chemin se trace entre eux */
function meet(a) {
  const crowd = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 11; c++) {
      crowd.push(`<circle cx="${50 + c * 30 + (r % 2) * 15}" cy="${42 + r * 36}" r="3.2" fill="${C.cream}" fill-opacity=".16"/>`);
    }
  }
  const pin = (x, y, color, d) => `
    <circle class="cov-pop" ${delay(d)} cx="${x}" cy="${y - 22}" r="34" fill="${color}" fill-opacity=".16"/>
    <path d="M${x} ${y}c-14-16-19-24-19-32a19 19 0 0 1 38 0c0 8-5 16-19 32z" fill="${color}"/>
    <circle cx="${x - 6}" cy="${y - 33}" r="2.8" fill="${C.ink}"/><circle cx="${x + 6}" cy="${y - 33}" r="2.8" fill="${C.ink}"/>
    <path d="M${x - 6} ${y - 25}q6 5 12 0" fill="none" stroke="${C.ink}" stroke-width="2" stroke-linecap="round"/>`;
  return `${crowd.join('')}
    <path d="M92 196C150 226 168 120 220 132S280 150 306 98" fill="none" stroke="${C.cream}" stroke-opacity=".2" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
    <path class="cov-draw" d="M92 196C150 226 168 120 220 132S280 150 306 98" fill="none" stroke="${a}" stroke-width="4" stroke-linecap="round" pathLength="1"/>
    ${pin(92, 196, a, 0)}${pin(306, 98, C.cream, 1.4)}`;
}

/* Kioku : une pile de fiches que l'on trie, un tampon « vu » (済) */
function swipe(a) {
  const card = (x, rot, opacity) =>
    `<rect x="${x}" y="48" width="112" height="160" rx="8" fill="${C.cream}" fill-opacity="${opacity}" transform="rotate(${rot} ${x + 56} 128)"/>`;
  return `${card(112, -10, 0.16)}${card(176, 9, 0.28)}
    <rect x="144" y="44" width="112" height="164" rx="8" fill="${C.cream}"/>
    <rect x="154" y="54" width="92" height="98" rx="4" fill="${C.ink}"/>
    <circle cx="214" cy="86" r="17" fill="${a}"/>
    <path d="M154 152l30-42 20 24 14-14 28 32z" fill="${C.cream}" fill-opacity=".28"/>
    <rect class="cov-type" ${delay(0.3)} x="154" y="164" width="76" height="8" rx="4" fill="${C.ink}" fill-opacity=".75"/>
    <rect class="cov-type" ${delay(0.6)} x="154" y="180" width="52" height="6" rx="3" fill="${C.ink}" fill-opacity=".35"/>
    <g class="cov-pop" ${delay(1)}><g transform="rotate(-12 250 190)">
      <rect x="228" y="168" width="44" height="44" rx="6" fill="${a}"/>
      <text x="250" y="200" text-anchor="middle" font-size="28" font-weight="700" fill="${C.cream}" font-family="'Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP',serif">済</text>
    </g></g>
    <path class="cov-draw" ${delay(0.8)} d="M288 128h46m-14-13 14 13-14 13" fill="none" stroke="${a}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
    <path class="cov-draw" ${delay(1.6)} d="M112 128H66m14-13-14 13 14 13" fill="none" stroke="${C.cream}" stroke-opacity=".5" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>`;
}

/* Projets venus de GitHub : l'historique d'un dépôt, une branche qui part et revient */
function branches(a) {
  const dot = (x, y, color, d) => `<circle class="cov-pop" ${delay(d)} cx="${x}" cy="${y}" r="10" fill="${color}"/>`;
  return `<path d="M48 170h304" stroke="${C.cream}" stroke-opacity=".28" stroke-width="4" stroke-linecap="round"/>
    <path class="cov-draw" d="M112 170C146 170 140 92 178 92h54c38 0 32 78 66 78" fill="none" stroke="${a}" stroke-width="4" stroke-linecap="round" pathLength="1"/>
    ${dot(76, 170, C.cream, 0)}${dot(112, 170, C.cream, 0.3)}${dot(182, 92, a, 0.8)}${dot(230, 92, a, 1.2)}${dot(298, 170, C.cream, 1.7)}${dot(336, 170, C.cream, 2)}`;
}

const COVERS = { rating, housing, sensors, calendar, documents, retrieval, meet, swipe, branches };

/** SVG de la couverture animée d'un projet (chaîne vide si aucune) */
export function cover(project) {
  const draw = COVERS[project.illustration];
  if (!draw) return '';
  return `<svg class="cover" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${draw(project.accent || '#7c5cff')}</svg>`;
}
