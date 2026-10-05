// Décor 3D : petite pièce de développeur stylisée (indépendante du personnage).
// Repère local : le personnage est à l'origine et regarde vers +Z (le bureau).
// Le futur avatar.glb ne remplace que le personnage : ce décor reste identique.
import * as THREE from 'three';

/* ------------------------------------------------------------------ */
/* Matériaux partagés                                                  */
/* ------------------------------------------------------------------ */

const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0, ...opts });

export const RM = {
  wall: mat(0x221c26),
  wallSide: mat(0x1d1821),
  floor: mat(0x18131a, { roughness: 0.95 }),
  rug: mat(0x2c2337, { roughness: 1 }),
  trim: mat(0x141016),
  wood: mat(0x5a4434, { roughness: 0.7 }),
  woodDark: mat(0x3b2c22, { roughness: 0.75 }),
  metal: mat(0x2a2630, { roughness: 0.45, metalness: 0.4 }),
  alu: mat(0xbfbcc6, { roughness: 0.35, metalness: 0.55 }),
  keys: mat(0x2a2830, { roughness: 0.7 }),
  chair: mat(0xe9e4da, { roughness: 0.6 }),
  chairDark: mat(0x9b97a3, { roughness: 0.5, metalness: 0.2 }),
  wheel: mat(0x242026),
  pot: mat(0xd9cfc2, { roughness: 0.65 }),
  leaf: mat(0x3f8f5f, { roughness: 0.75 }),
  leafDark: mat(0x2d6e48, { roughness: 0.75 }),
  shade: mat(0xd2702f, { roughness: 0.6, side: THREE.DoubleSide }),
  bulb: new THREE.MeshBasicMaterial({ color: 0xffc58a }),
  books: [0x7c5cff, 0xff8a3d, 0xe8e0d2, 0x2f8f86, 0x3a3242, 0xb3473f].map((c) => mat(c, { roughness: 0.8 })),
};

function mesh(geometry, material, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/* ------------------------------------------------------------------ */
/* Textures dessinées (texte réel, aucun logo)                          */
/* ------------------------------------------------------------------ */

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const FONT = '"Clash Display", "Arial Black", Arial, sans-serif';

/** Dos de livre avec un titre vertical */
function spineTexture(label, bg, fg) {
  return canvasTexture(64, 256, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(0, 18, w, 3);
    ctx.fillRect(0, h - 21, w, 3);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = `600 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 2);
    ctx.restore();
  });
}

/** Affiche « DREAM · CODE · BUILD » */
function posterTexture() {
  return canvasTexture(320, 448, (ctx, w, h) => {
    ctx.fillStyle = '#17131b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f2ede4';
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const words = [
      ['DREAM', '#f2ede4'],
      ['CODE', '#7c5cff'],
      ['BUILD', '#ff8a3d'],
    ];
    words.forEach(([word, color], i) => {
      ctx.fillStyle = color;
      ctx.font = `700 74px ${FONT}`;
      ctx.fillText(word, 34, 130 + i * 112);
      if (i < 2) {
        ctx.fillStyle = '#f2ede4';
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(46, 166 + i * 112, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    });
  });
}

/** Mug crème avec « EK » */
function mugTexture() {
  return canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ece5d8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#5b3fe0';
    ctx.font = `700 120px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EK', w * 0.25, h * 0.54);
  });
}

/** Écran du portable : éditeur de code sombre (lignes colorées, pas de texte lisible) */
function screenTexture() {
  return canvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#141119';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1c1822';
    ctx.fillRect(0, 0, 70, h);
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const colors = ['#7c5cff', '#ff8a3d', '#e8e0d2', '#8fd3c5', '#b8a7ff'];
    let indent = 0;
    for (let y = 26; y < h - 14; y += 20) {
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#e8e0d2';
      ctx.fillRect(22, y - 3, 24, 6);
      ctx.globalAlpha = 0.9;
      let x = 90 + indent * 24;
      const tokens = 1 + Math.floor(rnd() * 4);
      for (let t = 0; t < tokens && x < w - 60; t++) {
        const tw = 18 + rnd() * 80;
        ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
        ctx.fillRect(x, y - 5, tw, 10);
        x += tw + 10;
      }
      indent = Math.min(3, Math.max(0, indent + (rnd() > 0.55 ? 1 : rnd() > 0.5 ? -1 : 0)));
    }
    ctx.globalAlpha = 1;
  });
}

/* ------------------------------------------------------------------ */
/* Éléments                                                             */
/* ------------------------------------------------------------------ */

function buildLaptop() {
  const laptop = new THREE.Group();
  laptop.position.set(0, 0.775, 0.53);
  laptop.add(mesh(new THREE.BoxGeometry(0.36, 0.016, 0.25), RM.alu, { y: 0.008 }));
  laptop.add(mesh(new THREE.PlaneGeometry(0.32, 0.12), RM.keys, { y: 0.0165, z: 0.02, rx: -Math.PI / 2, cast: false }));
  laptop.add(mesh(new THREE.PlaneGeometry(0.11, 0.06), RM.keys, { y: 0.0165, z: -0.085, rx: -Math.PI / 2, cast: false }));
  // Écran (charnière côté bureau, l'écran fait face au personnage). Aucun logo au dos.
  const lid = new THREE.Group();
  lid.position.set(0, 0.016, 0.125);
  lid.rotation.x = 0.26;
  const lidGeo = new THREE.BoxGeometry(0.36, 0.24, 0.012);
  lidGeo.translate(0, 0.12, 0);
  lid.add(mesh(lidGeo, RM.alu));
  const tex = screenTexture();
  const screen = mesh(
    new THREE.PlaneGeometry(0.33, 0.21),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.9, roughness: 0.4 }),
    { y: 0.12, z: -0.0065, ry: Math.PI, cast: false },
  );
  lid.add(screen);
  laptop.add(lid);
  return laptop;
}

function buildLamp(isMobile) {
  const lamp = new THREE.Group();
  lamp.position.set(0.6, 0.775, 0.86);
  lamp.rotation.y = Math.PI; // bras tourné vers le centre du bureau
  lamp.add(mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.025, 20), RM.metal, { y: 0.012 }));
  const arm = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.42, 8), RM.metal, { x: 0.05, y: 0.21, rz: -0.25 });
  lamp.add(arm);
  const head = new THREE.Group();
  head.position.set(0.105, 0.41, 0);
  head.rotation.z = -0.9;
  head.rotation.x = -0.35;
  head.add(mesh(new THREE.ConeGeometry(0.075, 0.1, 20, 1, true), RM.shade, { y: -0.03 }));
  head.add(mesh(new THREE.SphereGeometry(0.025, 12, 8), RM.bulb, { y: -0.055, cast: false, receive: false }));
  lamp.add(head);

  // Lumière chaude de la lampe (une des deux lumières avec ombres sur ordinateur)
  const light = isMobile ? new THREE.PointLight(0xff9a4d, 2.2, 2.2, 2) : new THREE.SpotLight(0xff9a4d, 9, 3, 0.95, 0.75, 2);
  light.position.set(0.16, 0.36, 0);
  lamp.add(light);
  if (!isMobile) {
    light.castShadow = true;
    light.shadow.mapSize.set(512, 512);
    light.shadow.bias = -0.0008;
    light.shadow.radius = 6;
    const target = new THREE.Object3D();
    target.position.set(0.55, -0.05, 0.4);
    lamp.add(target);
    light.target = target;
  }
  return lamp;
}

function buildPlant() {
  const plant = new THREE.Group();
  plant.position.set(-0.58, 0.775, 0.9);
  plant.add(mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.11, 18), RM.pot, { y: 0.055 }));
  const leafGeo = new THREE.SphereGeometry(1, 10, 6);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const tilt = 0.35 + (k % 3) * 0.2;
    const leaf = mesh(leafGeo, k % 2 ? RM.leaf : RM.leafDark, { x: Math.sin(a) * 0.03, y: 0.17 + (k % 3) * 0.02, z: Math.cos(a) * 0.03 });
    leaf.scale.set(0.024, 0.095, 0.01);
    leaf.rotation.set(Math.cos(a) * tilt, a, -Math.sin(a) * tilt);
    plant.add(leaf);
  }
  return plant;
}

function buildMug() {
  const mug = new THREE.Group();
  mug.position.set(0.38, 0.775, 0.42);
  mug.rotation.y = 2.4; // « EK » tourné vers le visiteur
  const tex = mugTexture();
  const body = mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.1, 24, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }), { y: 0.05 });
  mug.add(body);
  mug.add(mesh(new THREE.CircleGeometry(0.04, 20), RM.woodDark, { y: 0.085, rx: -Math.PI / 2, cast: false })); // café
  mug.add(mesh(new THREE.TorusGeometry(0.026, 0.007, 8, 16), RM.pot, { x: -0.045, y: 0.05 }));
  return mug;
}

function buildShelf(isMobile) {
  const shelf = new THREE.Group();
  shelf.position.set(0.55, 1.42, -0.86);
  shelf.add(mesh(new THREE.BoxGeometry(0.95, 0.03, 0.2), RM.wood));
  for (const x of [-0.4, 0.4]) shelf.add(mesh(new THREE.BoxGeometry(0.02, 0.08, 0.16), RM.metal, { x, y: -0.05 }));

  // Livres : trois dos titrés (React, Node.js, Python) et quelques livres unis
  const titled = [
    ['React', '#3a3242', '#e8e0d2'],
    ['Node.js', '#2f8f86', '#f2ede4'],
    ['Python', '#e8e0d2', '#2a2230'],
  ];
  let x = -0.42;
  const count = isMobile ? 7 : 10;
  for (let i = 0; i < count; i++) {
    const h = 0.17 + ((i * 37) % 9) / 100;
    const w = 0.035 + ((i * 13) % 3) / 100;
    const geo = new THREE.BoxGeometry(w, h, 0.15);
    let material = RM.books[i % RM.books.length];
    if (i >= 1 && i <= 3) {
      const [label, bg, fg] = titled[i - 1];
      const spine = new THREE.MeshStandardMaterial({ map: spineTexture(label, bg, fg), roughness: 0.8 });
      const side = mat(bg, { roughness: 0.8 });
      material = [side, side, side, side, spine, side]; // dos du livre face à la pièce (+Z)
    }
    const book = mesh(geo, material, { x: x + w / 2, y: 0.015 + h / 2 });
    if (i === count - 1) {
      book.rotation.z = 0.32; // dernier livre penché
      book.position.x += 0.03;
    }
    shelf.add(book);
    x += w + 0.006;
  }
  return shelf;
}

function buildPoster() {
  const poster = new THREE.Group();
  poster.position.set(-1.235, 1.3, 0.12);
  poster.rotation.y = Math.PI / 2;
  poster.add(mesh(new THREE.BoxGeometry(0.5, 0.68, 0.015), RM.trim, { cast: false }));
  poster.add(mesh(new THREE.PlaneGeometry(0.46, 0.64), new THREE.MeshStandardMaterial({ map: posterTexture(), roughness: 0.9 }), { z: 0.009, cast: false }));
  return poster;
}

function buildDesk() {
  const desk = new THREE.Group();
  desk.add(mesh(new THREE.BoxGeometry(1.45, 0.05, 0.72), RM.wood, { y: 0.75, z: 0.64 }));
  const legGeo = new THREE.BoxGeometry(0.045, 0.73, 0.045);
  for (const [x, z] of [[-0.66, 0.33], [0.66, 0.33], [-0.66, 0.95], [0.66, 0.95]]) {
    desk.add(mesh(legGeo, RM.woodDark, { x, y: 0.365, z }));
  }
  return desk;
}

/** Chaise de bureau (tourne avec le personnage) */
export function buildChair() {
  const chair = new THREE.Group();
  chair.add(mesh(new THREE.BoxGeometry(0.52, 0.07, 0.5), RM.chair, { y: 0.485 }));
  chair.add(mesh(new THREE.BoxGeometry(0.5, 0.56, 0.06), RM.chair, { y: 0.85, z: -0.27, rx: -0.12 }));
  chair.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 12), RM.chairDark, { y: 0.29 }));
  chair.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12), RM.chairDark, { y: 0.63, z: -0.24, rx: -0.1 }));
  const armGeo = new THREE.BoxGeometry(0.035, 0.03, 0.3);
  const wheelGeo = new THREE.SphereGeometry(0.03, 10, 8);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    chair.add(mesh(armGeo, RM.chairDark, { x: Math.sin(a) * 0.15, y: 0.1, z: Math.cos(a) * 0.15, ry: a }));
    chair.add(mesh(wheelGeo, RM.wheel, { x: Math.sin(a) * 0.29, y: 0.03, z: Math.cos(a) * 0.29 }));
  }
  return chair;
}

/**
 * Pièce complète : sol, deux murs en coupe (façon maquette), bureau, portable, lampe, plante, mug,
 * étagère avec livres et affiche. Renvoie le groupe (à ajouter au rig).
 */
export function buildRoom({ isMobile = false } = {}) {
  const room = new THREE.Group();
  room.name = 'room';

  // Sol + tapis
  room.add(mesh(new THREE.BoxGeometry(2.6, 0.04, 2.45), RM.floor, { x: 0.05, y: -0.02, z: 0.27, cast: false }));
  room.add(mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.008, 48), RM.rug, { y: 0.004, z: 0.12, cast: false }));

  // Murs (fond + gauche), plinthes
  room.add(mesh(new THREE.BoxGeometry(2.6, 2.05, 0.06), RM.wall, { x: 0.05, y: 1.005, z: -0.98, cast: false }));
  room.add(mesh(new THREE.BoxGeometry(0.06, 2.05, 2.45), RM.wallSide, { x: -1.28, y: 1.005, z: 0.27, cast: false }));
  room.add(mesh(new THREE.BoxGeometry(2.6, 0.08, 0.02), RM.trim, { x: 0.05, y: 0.04, z: -0.94, cast: false }));
  room.add(mesh(new THREE.BoxGeometry(0.02, 0.08, 2.45), RM.trim, { x: -1.24, y: 0.04, z: 0.27, cast: false }));

  room.add(buildDesk(), buildLaptop(), buildLamp(isMobile), buildPlant(), buildMug(), buildShelf(isMobile), buildPoster());

  // Lumière de l'écran qui éclaire le visage
  const screenLight = new THREE.PointLight(0xc7c9ff, 1.6, 1.3, 2);
  screenLight.position.set(0, 1.02, 0.5);
  room.add(screenLight);

  return room;
}
