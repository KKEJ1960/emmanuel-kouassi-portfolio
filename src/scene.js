import * as THREE from 'three';
import { buildRoom, buildChair } from './room.js';

/* ------------------------------------------------------------------ */
/* Configuration                                                       */
/* ------------------------------------------------------------------ */

const AVATAR_URL = '/models/avatar.glb';

// Placement de l'avatar GLB (à ajuster selon le modèle).
// Repère local : le personnage regarde vers +Z (vers le bureau), pieds au sol (y = 0).
const AVATAR = {
  height: 1.62, // hauteur cible en mètres (personnage assis : ~1.6)
  position: new THREE.Vector3(0, 0, 0.02),
  rotationY: 0,
};

const ACCENT = 0x7c5cff;
const DEG = Math.PI / 180;
const LOOK_MAX_YAW = 35 * DEG; // rotation max de la tête due au pointeur
const LOOK_MAX_PITCH = 20 * DEG;
const LOOK_LERP = 0.08;
const GAZE_GAIN = 1.1; // écart pointeur ↔ tête (en largeur d'écran) → angle du regard

/**
 * État piloté par GSAP (animations.js) et lu à chaque frame.
 * shiftX / shiftY : décalage du cadrage en coordonnées écran (-1 → 1),
 * indépendant de la distance caméra, pour placer le personnage à gauche, à droite, en haut…
 */
export const sceneState = {
  camX: 0, camY: 1.5, camZ: 6,
  lookX: 0, lookY: 0.85, lookZ: 0,
  shiftX: 0, shiftY: 0.3,
  rigRotY: -0.7, rigScale: 1, rigX: 0,
  swivel: 0, // rotation de la chaise + personnage par rapport au bureau
  attention: 0.85, // 0 : regarde devant lui (l'écran), 1 : se tourne vers la caméra
};

const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
/** lerp indépendant du framerate (facteur exprimé pour 60 fps) */
const damp = (a, b, factor, dt) => lerp(a, b, 1 - Math.pow(1 - factor, dt * 60));
/** différence d'angles ramenée dans [-π, π] */
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/* ------------------------------------------------------------------ */
/* Matériaux                                                           */
/* ------------------------------------------------------------------ */

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts });

const M = {
  skin: mat(0x7a4b30, { roughness: 0.75 }),
  hoodie: mat(0x2a2531),
  hoodieDark: mat(0x1e1a24),
  pants: mat(0x1a171e),
  shoe: mat(0xece6dc, { roughness: 0.6 }),
  sole: mat(0x2a2a2a),
  beanie: mat(0x6b4cf2, { roughness: 0.95 }), // bonnet en maille violet
  beanieCuff: mat(0x5639d4, { roughness: 0.95 }),
  eyeWhite: mat(0xffffff, { roughness: 0.25 }),
  pupil: mat(0x120d10, { roughness: 0.15 }),
  shine: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  mouth: mat(0x3a1f17),
};

function mesh(geometry, material, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Capsule orientée vers -Y depuis l'origine (pratique pour bras et jambes). */
function limb(radius, length, material) {
  const g = new THREE.CapsuleGeometry(radius, length, 6, 14);
  g.translate(0, -length / 2, 0);
  return mesh(g, material);
}

/* ------------------------------------------------------------------ */
/* Personnage provisoire (primitives, style cartoon)                   */
/* ------------------------------------------------------------------ */

function buildPlaceholder() {
  const root = new THREE.Group();
  root.name = 'placeholder';

  // Jambes (assis) : cuisses vers l'avant, tibias vers le sol
  for (const side of [-1, 1]) {
    const thigh = limb(0.075, 0.34, M.pants);
    thigh.position.set(side * 0.1, 0.6, 0.0);
    thigh.rotation.x = -Math.PI / 2;
    root.add(thigh);
    const shin = limb(0.065, 0.42, M.pants);
    shin.position.set(side * 0.1, 0.6, 0.42);
    root.add(shin);
    root.add(mesh(new THREE.BoxGeometry(0.11, 0.07, 0.22), M.shoe, { x: side * 0.1, y: 0.06, z: 0.47 }));
    root.add(mesh(new THREE.BoxGeometry(0.115, 0.02, 0.225), M.sole, { x: side * 0.1, y: 0.015, z: 0.47 }));
  }

  // Buste (capsule = cylindre + deux sphères), groupe animé par la respiration
  const torso = new THREE.Group();
  torso.position.set(0, 0.56, 0);
  root.add(torso);
  const body = new THREE.Group();
  body.scale.set(1, 1, 0.82);
  torso.add(body);
  body.add(mesh(new THREE.CylinderGeometry(0.21, 0.2, 0.26, 24), M.hoodie, { y: 0.33 }));
  body.add(mesh(new THREE.SphereGeometry(0.21, 24, 16), M.hoodie, { y: 0.46, sy: 0.75 }));
  body.add(mesh(new THREE.SphereGeometry(0.2, 24, 16), M.hoodie, { y: 0.2, sy: 0.7 }));
  // Capuche rabattue dans le dos, poche kangourou et cordons
  body.add(mesh(new THREE.SphereGeometry(0.17, 20, 14), M.hoodieDark, { y: 0.56, z: -0.14, sx: 1.15, sy: 0.62, sz: 0.7 }));
  body.add(mesh(new THREE.BoxGeometry(0.22, 0.09, 0.02), M.hoodieDark, { y: 0.24, z: 0.2 }));
  for (const side of [-1, 1]) {
    body.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 6), M.eyeWhite, { x: side * 0.04, y: 0.5, z: 0.2 }));
  }

  // Bras : épaule > bras > coude > avant-bras > main
  const arms = {};
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.24, 0.5, 0);
    torso.add(shoulder);
    shoulder.add(limb(0.06, 0.24, M.hoodie));
    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);
    elbow.add(limb(0.052, 0.22, M.hoodie));
    elbow.add(mesh(new THREE.SphereGeometry(0.058, 16, 12), M.skin, { y: -0.29 }));
    arms[side === -1 ? 'right' : 'left'] = { shoulder, elbow };
  }

  // Cou + tête (deux pivots : le cou prend 30 % de la rotation, la tête 70 %)
  const neck = new THREE.Group();
  neck.position.set(0, 0.58, 0);
  torso.add(neck);
  neck.add(mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.12, 14), M.skin, { y: 0.03 }));
  const head = new THREE.Group();
  head.position.set(0, 0.08, 0);
  neck.add(head);

  const R = 0.27;
  head.add(mesh(new THREE.SphereGeometry(R, 32, 24), M.skin, { y: 0.22, sz: 0.95 }));
  for (const side of [-1, 1]) {
    head.add(mesh(new THREE.SphereGeometry(0.055, 12, 10), M.skin, { x: side * 0.262, y: 0.2, sx: 0.5 }));
  }
  head.add(mesh(new THREE.SphereGeometry(0.035, 12, 10), M.skin, { y: 0.18, z: 0.262 }));
  const mouth = mesh(new THREE.TorusGeometry(0.05, 0.009, 8, 20, Math.PI), M.mouth, { y: 0.115, z: 0.235, rz: Math.PI, rx: 0.35 });
  head.add(mouth);
  // Bouche ouverte (invisible au repos) : animée quand l'avatar « parle »
  const mouthOpen = mesh(new THREE.SphereGeometry(0.042, 18, 12), M.mouth, { y: 0.108, z: 0.228, sy: 0.02, sz: 0.45 });
  mouthOpen.castShadow = false;
  head.add(mouthOpen);

  // Yeux (le groupe est écrasé verticalement pour cligner ; les pupilles suivent le pointeur)
  const eyes = [];
  const pupils = [];
  // Grands yeux expressifs (style cartoon 3D) avec reflet ; le groupe s'écrase pour cligner
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * 0.102, 0.232, 0.212);
    eye.rotation.y = side * 0.34;
    eye.add(mesh(new THREE.SphereGeometry(0.066, 20, 14), M.eyeWhite, { sz: 0.5, sy: 1.14 }));
    const pupil = mesh(new THREE.SphereGeometry(0.038, 16, 12), M.pupil, { z: 0.02, sz: 0.5, sy: 1.12 });
    eye.add(pupil);
    const shine = mesh(new THREE.SphereGeometry(0.011, 8, 6), M.shine, { x: 0.014, y: 0.022, z: 0.038 });
    shine.castShadow = false;
    eye.add(shine);
    head.add(eye);
    eyes.push(eye);
    pupils.push(pupil);
  }

  // Bonnet en maille : dôme + revers épais + petit bout replié
  const beanie = new THREE.Group();
  beanie.position.set(0, 0.33, 0);
  beanie.rotation.x = -0.12;
  beanie.add(mesh(new THREE.SphereGeometry(R * 1.07, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), M.beanie, { sy: 1.12 }));
  beanie.add(mesh(new THREE.CylinderGeometry(R * 1.1, R * 1.1, 0.075, 32), M.beanieCuff, { y: 0.02 }));
  beanie.add(mesh(new THREE.SphereGeometry(0.045, 12, 10), M.beanie, { y: R * 1.07 * 1.12 - 0.01, z: -0.03, sx: 1.1, sy: 0.8 }));
  head.add(beanie);

  return { root, torso, neck, head, eyes, pupils, arms, mouth, mouthOpen };
}

/* ------------------------------------------------------------------ */
/* Poses des bras (personnage provisoire)                              */
/* ------------------------------------------------------------------ */

const POSES = {
  // [épaule.x, épaule.z, coude.x, coude.z]
  idle: { l: [-0.25, 0.08, -0.85, 0], r: [-0.25, -0.08, -0.85, 0] },
  typing: { l: [-0.9, 0.12, -0.62, 0], r: [-0.9, -0.12, -0.62, 0] },
  wave: { r: [-0.15, -2.55, -0.2, -0.35] },
  // Main droite levée devant lui, comme quand on explique quelque chose
  explain: { r: [-0.75, -0.3, -1.25, 0.25] },
};

function applyArm(arm, a) {
  arm.shoulder.rotation.x = a[0];
  arm.shoulder.rotation.z = a[1];
  arm.elbow.rotation.x = a[2];
  arm.elbow.rotation.z = a[3];
}

const mix4 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

/* ------------------------------------------------------------------ */
/* Scène                                                               */
/* ------------------------------------------------------------------ */

export function initScene({ canvas, isMobile = false, reducedMotion = false, onProgress = () => {}, onReady = () => {} }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    // WebGL indisponible : le site reste utilisable sans la 3D
    canvas.style.display = 'none';
    onProgress(1);
    onReady();
    return { setPointer() {}, setActivity() {}, setFocus() {}, setActivityOverride() {}, setChatMode() {}, setTalking() {}, getHeadScreen: () => null };
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.shadowMap.enabled = !isMobile;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 60);

  /* Éclairage : ambiance sombre, lumière principale douce, rim violette ; la lampe et l'écran sont dans room.js.
     Ombres : uniquement la lumière principale et la lampe (et aucune sur mobile). */
  scene.add(new THREE.AmbientLight(0xfff1e6, 0.22));

  const key = new THREE.DirectionalLight(0xfff4ea, 1.35);
  key.position.set(-3.2, 5, 3.5);
  key.castShadow = !isMobile;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -2;
  key.shadow.camera.right = 2;
  key.shadow.camera.top = 2.4;
  key.shadow.camera.bottom = -1.8;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 14;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  scene.add(key);

  // Rim light violette : repositionnée à chaque frame derrière le personnage (par rapport à la caméra)
  const rim = new THREE.DirectionalLight(ACCENT, 3.2);
  scene.add(rim, rim.target);

  /* Rig : pièce (décor) + chaise + personnage */
  const rig = new THREE.Group();
  scene.add(rig);
  rig.add(buildRoom({ isMobile }));
  const swivel = new THREE.Group();
  rig.add(swivel);
  swivel.add(buildChair());
  const character = new THREE.Group();
  character.name = 'character';
  swivel.add(character);

  /* Contrôleurs d'animation (renseignés selon GLB ou personnage provisoire) */
  const look = { yaw: 0, pitch: 0 };
  const gaze = { yaw: 0, pitch: 0 }; // reste du mouvement, fait par les yeux
  const pointer = { active: false, x: 0, y: 0 };
  const weights = { typing: 0, wave: 0 };
  let activity = 'idle';
  let placeholder = null;
  let avatar = null; // { root, head, neck, spine, eyes, mixer, actions, current, blinkMeshes }
  let blinkT = -1;
  let nextBlink = 2 + Math.random() * 2;
  let elapsed = 0;

  /* ---------------- Chargement ---------------- */

  const finish = () => {
    onProgress(1);
    onReady();
  };

  const usePlaceholder = () => {
    placeholder = buildPlaceholder();
    character.add(placeholder.root);
    finish();
  };

  if (__HAS_AVATAR__) loadAvatar();
  else usePlaceholder();

  async function loadAvatar() {
    // Import à la demande : les loaders (et le décodeur Draco) ne sont inclus que si un avatar existe
    try {
      const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
        import('three/examples/jsm/loaders/GLTFLoader.js'),
        import('three/examples/jsm/loaders/DRACOLoader.js'),
      ]);
      const draco = new DRACOLoader();
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);
      const gltf = await loader.loadAsync(AVATAR_URL, (e) => {
        if (e.lengthComputable && e.total) onProgress(Math.min(0.99, e.loaded / e.total));
      });
      draco.dispose();
      setupAvatar(gltf);
      finish();
    } catch (err) {
      console.warn('Avatar GLB non chargé, personnage provisoire utilisé.', err);
      usePlaceholder();
    }
  }

  function setupAvatar(gltf) {
    const root = gltf.scene;
    root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });

    // Mise à l'échelle et placement
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const s = size.y > 0 ? AVATAR.height / size.y : 1;
    root.scale.setScalar(s);
    box.setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    root.position.set(AVATAR.position.x - center.x, AVATAR.position.y - box.min.y, AVATAR.position.z - center.z);
    root.rotation.y = AVATAR.rotationY;
    character.add(root);

    // Squelette : os de la tête, du cou et des yeux
    let head = null;
    let neck = null;
    let spine = null;
    const eyes = [];
    const blinkMeshes = [];
    const mouthMeshes = [];
    root.traverse((o) => {
      const n = (o.name || '').toLowerCase();
      if (o.isBone) {
        if (!head && n.includes('head') && !n.includes('top') && !n.includes('end')) head = o;
        if (!neck && n.includes('neck')) neck = o;
        if (!spine && /spine.?2|chest|spine.?1/.test(n)) spine = o;
        if (/eye/.test(n) && !/brow|lash|lid|end/.test(n)) eyes.push({ bone: o, rest: o.quaternion.clone() });
      }
      if (o.isMesh && o.morphTargetDictionary) {
        const mouthIdx = Object.keys(o.morphTargetDictionary).filter((k) => /jawopen|mouthopen|mouth_open|viseme_aa/i.test(k));
        if (mouthIdx.length) mouthMeshes.push({ mesh: o, indices: mouthIdx.map((k) => o.morphTargetDictionary[k]) });
        const idx = Object.keys(o.morphTargetDictionary).filter((k) => /blink|eyesclosed|eye_close/i.test(k));
        if (idx.length) blinkMeshes.push({ mesh: o, indices: idx.map((k) => o.morphTargetDictionary[k]) });
      }
    });
    // Sans squelette : on fait pivoter le groupe/maillage nommé « head » s'il existe
    if (!head) root.traverse((o) => { if (!head && /head/i.test(o.name)) head = o; });

    const rest = (o) => (o ? o.quaternion.clone() : null);
    avatar = { root, head, neck, spine, eyes, headRest: rest(head), neckRest: rest(neck), spineRest: rest(spine), blinkMeshes, mouthMeshes };

    // Animations : Idle / Typing / Waving (optionnelles)
    if (gltf.animations && gltf.animations.length) {
      const mixer = new THREE.AnimationMixer(root);
      const find = (re) => gltf.animations.find((c) => re.test(c.name));
      const clips = { idle: find(/idle/i), typing: find(/typ/i), waving: find(/wav/i) };
      const actions = {};
      for (const [k, clip] of Object.entries(clips)) if (clip) actions[k] = mixer.clipAction(clip);
      avatar.mixer = mixer;
      avatar.actions = actions;
      const first = actions.idle || Object.values(actions)[0];
      if (first) {
        first.play();
        avatar.current = first;
      }
    }
  }

  /* ---------------- API publique ---------------- */

  /** Position du pointeur (souris ou doigt) en pixels écran : la tête et les yeux la suivent. */
  function setPointer(clientX, clientY) {
    if (focus) return; // suivi en pause pendant que le chat est ouvert
    pointer.active = true;
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
  }

  /**
   * Regard imposé : un point de l'écran {x, y} (ex. le panneau du chat), 'camera' (il regarde le visiteur)
   * ou null (retour au suivi du pointeur).
   */
  let focus = null;
  let savedPointer = null;
  function setFocus(target) {
    if (target) {
      if (!focus) savedPointer = { ...pointer };
      focus = target;
      if (target !== 'camera') {
        pointer.active = true;
        pointer.x = (target.x / window.innerWidth) * 2 - 1;
        pointer.y = -(target.y / window.innerHeight) * 2 + 1;
      }
    } else if (focus) {
      focus = null;
      Object.assign(pointer, savedPointer);
    }
  }

  /* Mode « conversation » : la caméra cadre l'avatar face au visiteur (fondu avec le plan de la section) */
  const CHAT_POSE = {
    desktop: { camX: 0.1, camY: 1.5, camZ: 4.4, lookX: 0, lookY: 1.12, lookZ: 0, shiftX: -0.4, shiftY: -0.02, rigRotY: -0.45, rigScale: 1, rigX: 0, swivel: 0.45, attention: 1 },
    mobile: { camX: 0.1, camY: 1.55, camZ: 6.2, lookX: 0, lookY: 1.2, lookZ: 0, shiftX: 0, shiftY: 0.6, rigRotY: -0.45, rigScale: 1, rigX: 0, swivel: 0.45, attention: 1 },
  };
  const view = { ...sceneState }; // état réellement affiché
  let chatTarget = 0;
  let chatBlend = 0;
  function setChatMode(on) {
    chatTarget = on ? 1 : 0;
  }
  function updateView(dt) {
    chatBlend = reducedMotion ? chatTarget : damp(chatBlend, chatTarget, 0.05, dt);
    const t = chatBlend * chatBlend * (3 - 2 * chatBlend); // easing
    const pose = window.innerWidth <= 768 ? CHAT_POSE.mobile : CHAT_POSE.desktop;
    for (const k in sceneState) view[k] = t > 0.0001 && k in pose ? lerp(sceneState[k], pose[k], t) : sceneState[k];
  }

  /* L'avatar « parle » : bouche animée, petits hochements, main qui accompagne */
  let talking = false;
  let talk = 0;
  function setTalking(on) {
    talking = on;
  }

  /** Position de la tête à l'écran (pixels) : sert à accrocher la bulle de dialogue. */
  const headScreen = { x: 0, y: 0 };
  function getHeadScreen() {
    return headScreen;
  }

  // Activité imposée (ex. « typing » pendant que l'IA répond), prioritaire sur celle de la section
  let sectionActivity = 'idle';
  let override = null;
  function applyActivity() {
    const name = override || sectionActivity;
    if (name === activity) return;
    activity = name;
    if (!avatar || !avatar.actions) return;
    const next = avatar.actions[name] || avatar.actions.idle;
    if (!next || next === avatar.current) return;
    next.reset().setEffectiveWeight(1).play();
    if (avatar.current) avatar.current.crossFadeTo(next, 0.6, false);
    avatar.current = next;
  }
  function setActivity(name) {
    sectionActivity = name;
    applyActivity();
  }
  function setActivityOverride(name) {
    override = name;
    applyActivity();
  }

  /* ---------------- Cadrage ---------------- */

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
  }
  resize();
  window.addEventListener('resize', resize);

  function updateCamera() {
    const s = view;
    camera.position.set(s.camX, s.camY, s.camZ);
    camera.lookAt(s.lookX, s.lookY, s.lookZ);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    // Décalage de l'image dans l'écran (lens shift) : déplace le sujet sans changer la perspective
    camera.projectionMatrix.elements[8] -= s.shiftX;
    camera.projectionMatrix.elements[9] -= s.shiftY;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  /* ---------------- Boucle ---------------- */

  const headWorld = new THREE.Vector3();
  const headNdc = new THREE.Vector3();
  const toCam = new THREE.Vector3();
  const gazeDir = new THREE.Vector3();
  const camRight = new THREE.Vector3();
  const camUp = new THREE.Vector3();
  const invQ = new THREE.Quaternion();
  const timer = new THREE.Timer();
  let raf = 0;
  let running = false;

  function updateRig() {
    const s = view;
    rig.position.x = s.rigX;
    rig.rotation.y = s.rigRotY;
    rig.scale.setScalar(s.rigScale);
    swivel.rotation.y = s.swivel;
  }

  /**
   * Regard : la cible est le pointeur, mesuré par rapport à la position de la tête À L'ÉCRAN.
   * Pointeur sur le visage → il regarde la caméra (donc vous) ; à droite → il tourne la tête à droite…
   * La tête est limitée à ±35° / ±20° ; les yeux font le reste.
   */
  function updateLook(dt) {
    character.updateWorldMatrix(true, false);
    headWorld.set(0, 1.42, 0).applyMatrix4(character.matrixWorld);
    character.getWorldQuaternion(invQ).invert();

    headNdc.copy(headWorld).project(camera);
    headScreen.x = (headNdc.x + 1) * 0.5 * window.innerWidth;
    headScreen.y = (1 - headNdc.y) * 0.5 * window.innerHeight;

    let dx = 0;
    let dy = 0;
    if (focus === 'camera') {
      // il regarde le visiteur, avec de légers mouvements naturels
      dx = reducedMotion ? 0 : Math.sin(elapsed * 0.9) * 0.05;
      dy = reducedMotion ? 0 : Math.sin(elapsed * 0.7) * 0.03;
    } else if (pointer.active) {
      dx = pointer.x - headNdc.x;
      dy = pointer.y - headNdc.y;
    } else if (!reducedMotion) {
      // Avant toute interaction : il regarde doucement autour de lui
      dx = Math.sin(elapsed * 0.45) * 0.35;
      dy = Math.sin(elapsed * 0.31) * 0.12;
    }

    // Direction vers la caméra, déviée dans le plan de l'écran selon le pointeur
    toCam.copy(camera.position).sub(headWorld).normalize();
    camRight.setFromMatrixColumn(camera.matrixWorld, 0);
    camUp.setFromMatrixColumn(camera.matrixWorld, 1);
    gazeDir.copy(toCam).addScaledVector(camRight, dx * GAZE_GAIN).addScaledVector(camUp, dy * GAZE_GAIN);

    // Angles dans le repère du personnage (yaw > 0 : vers sa gauche ; pitch > 0 : vers le bas)
    toCam.applyQuaternion(invQ);
    gazeDir.applyQuaternion(invQ);
    const camYaw = Math.atan2(toCam.x, toCam.z);
    const camPitch = -Math.atan2(toCam.y, Math.hypot(toCam.x, toCam.z));
    const offYaw = angleDiff(Math.atan2(gazeDir.x, gazeDir.z), camYaw);
    const offPitch = -Math.atan2(gazeDir.y, Math.hypot(gazeDir.x, gazeDir.z)) - camPitch;

    const a = view.attention;
    const headYaw = clamp(camYaw, -1.2, 1.2) * a + clamp(offYaw, -LOOK_MAX_YAW, LOOK_MAX_YAW);
    const headPitch = clamp(camPitch, -0.4, 0.4) * a + clamp(offPitch, -LOOK_MAX_PITCH, LOOK_MAX_PITCH);
    look.yaw = damp(look.yaw, headYaw, LOOK_LERP, dt);
    look.pitch = damp(look.pitch, headPitch, LOOK_LERP, dt);

    // Les yeux visent la cible exacte (plus vite que la tête)
    const eyeYaw = clamp(angleDiff(camYaw + offYaw, look.yaw), -0.6, 0.6);
    const eyePitch = clamp(camPitch + offPitch - look.pitch, -0.45, 0.45);
    gaze.yaw = damp(gaze.yaw, eyeYaw, 0.25, dt);
    gaze.pitch = damp(gaze.pitch, eyePitch, 0.25, dt);
    return headWorld;
  }

  function animatePlaceholder(dt) {
    const p = placeholder;

    // Bras : mélange idle / frappe / salut
    weights.typing = damp(weights.typing, activity === 'typing' ? 1 : 0, 0.06, dt);
    weights.wave = damp(weights.wave, activity === 'waving' ? 1 : 0, 0.06, dt);

    // Le buste accompagne un peu le regard (sauf pendant la frappe)
    const twist = clamp(look.yaw * 0.15, -0.12, 0.12) * (1 - weights.typing);
    p.torso.rotation.y = twist;

    // Tête 70 %, cou 30 % (moins la part prise par le buste)
    const yaw = look.yaw - twist;
    p.neck.rotation.set(look.pitch * 0.3, yaw * 0.3, 0);
    p.head.rotation.set(look.pitch * 0.7, yaw * 0.7, 0);

    // Pupilles
    for (const pupil of p.pupils) {
      pupil.position.x = Math.sin(gaze.yaw) * 0.03;
      pupil.position.y = -Math.sin(gaze.pitch) * 0.026;
    }

    // Respiration
    const breath = reducedMotion ? 0 : Math.sin(elapsed * 1.7);
    p.torso.position.y = 0.56 + breath * 0.008;
    p.torso.scale.set(1 + breath * 0.008, 1, 1 + breath * 0.012);

    const tap = reducedMotion ? 0 : 1;
    const left = mix4(POSES.idle.l, POSES.typing.l, weights.typing);
    const right = mix4(POSES.idle.r, POSES.typing.r, weights.typing);
    left[2] += Math.sin(elapsed * 17) * 0.06 * weights.typing * tap;
    right[2] += Math.sin(elapsed * 15 + 1.3) * 0.06 * weights.typing * tap;
    const wave = POSES.wave.r.slice();
    wave[3] += Math.sin(elapsed * 7) * 0.45 * tap;
    applyArm(p.arms.left, left);
    applyArm(p.arms.right, mix4(right, wave, weights.wave));

    // Pendant la frappe, la tête s'incline un peu vers l'écran
    p.head.rotation.x += 0.08 * weights.typing;

    // Parole : bouche qui s'ouvre au rythme de syllabes, petits hochements, main qui explique
    talk = damp(talk, talking ? 1 : 0, 0.15, dt);
    const syllables = reducedMotion ? 0.5 : Math.abs(Math.sin(elapsed * 13)) * (0.55 + 0.45 * Math.sin(elapsed * 4.7));
    p.mouthOpen.scale.y = 0.02 + talk * syllables * 0.75;
    p.mouth.scale.set(1, 1 - talk * 0.35, 1);
    if (!reducedMotion) p.head.rotation.x += Math.sin(elapsed * 3.1) * 0.035 * talk;
    const explain = POSES.explain.r.slice();
    explain[2] += reducedMotion ? 0 : Math.sin(elapsed * 2.6) * 0.18;
    applyArm(p.arms.right, mix4(mix4(right, wave, weights.wave), explain, talk * (1 - weights.wave)));

    blink(dt, (k) => p.eyes.forEach((e) => (e.scale.y = Math.max(0.08, 1 - k))));
  }

  function animateAvatar(dt) {
    const a = avatar;
    if (a.mixer) a.mixer.update(dt);
    const animated = !!(a.mixer && a.current);
    // Pas d'animation « Typing » dans le GLB : léger mouvement de tête pendant que l'IA répond
    if (activity === 'typing' && !a.actions?.typing && !reducedMotion) look.pitch += Math.sin(elapsed * 6) * 0.004;

    const rotateBone = (bone, restQ, pitch, yaw) => {
      if (!bone) return;
      tmpE.set(pitch, yaw, 0);
      tmpQ.setFromEuler(tmpE);
      if (animated) bone.quaternion.multiply(tmpQ);
      else bone.quaternion.copy(restQ).multiply(tmpQ);
    };
    if (a.neck) {
      rotateBone(a.neck, a.neckRest, look.pitch * 0.3, look.yaw * 0.3);
      rotateBone(a.head, a.headRest, look.pitch * 0.7, look.yaw * 0.7);
    } else {
      rotateBone(a.head, a.headRest, look.pitch, look.yaw);
    }
    for (const eye of a.eyes) rotateBone(eye.bone, eye.rest, gaze.pitch * 0.8, gaze.yaw * 0.8);

    // Respiration (si pas d'animation qui s'en charge)
    if (!animated && !reducedMotion) {
      const breath = Math.sin(elapsed * 1.7);
      if (a.spine) {
        tmpE.set(breath * 0.02, 0, 0);
        a.spine.quaternion.copy(a.spineRest).multiply(tmpQ.setFromEuler(tmpE));
      } else {
        a.root.position.y += (breath * 0.004 - (a.breathPrev || 0));
        a.breathPrev = breath * 0.004;
      }
    }

    // Parole : morph targets de bouche, sinon léger hochement de tête
    talk = damp(talk, talking ? 1 : 0, 0.15, dt);
    const open = talk * Math.abs(Math.sin(elapsed * 13)) * 0.7;
    if (a.mouthMeshes.length) a.mouthMeshes.forEach(({ mesh: m, indices }) => indices.forEach((i) => (m.morphTargetInfluences[i] = open)));
    else if (!reducedMotion) look.pitch += Math.sin(elapsed * 3.1) * 0.01 * talk;

    if (a.blinkMeshes.length) {
      blink(dt, (k) => a.blinkMeshes.forEach(({ mesh: m, indices }) => indices.forEach((i) => (m.morphTargetInfluences[i] = k))));
    }
  }

  /** Clignement aléatoire toutes les 3 à 6 s. apply(k) avec k ∈ [0,1] (1 = yeux fermés) */
  function blink(dt, apply) {
    nextBlink -= dt;
    if (nextBlink <= 0 && blinkT < 0) {
      blinkT = 0;
      nextBlink = 3 + Math.random() * 3;
    }
    if (blinkT >= 0) {
      blinkT += dt;
      const d = 0.16;
      const k = blinkT < d ? Math.sin((blinkT / d) * Math.PI) : 0;
      apply(k);
      if (blinkT >= d) blinkT = -1;
    }
  }

  function updateRim(head) {
    // Lumière placée derrière le personnage, à l'opposé de la caméra → contour lumineux
    tmpV2.copy(head).sub(camera.position).setY(0).normalize();
    rim.position.copy(head).addScaledVector(tmpV2, 3).add(tmpV.set(0, 1.6, 0));
    rim.target.position.copy(head).setY(head.y - 0.5);
  }

  function tick() {
    raf = requestAnimationFrame(tick);
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.1);
    elapsed += dt;

    updateView(dt);
    updateRig();
    updateCamera();
    const head = updateLook(dt);
    if (placeholder) animatePlaceholder(dt);
    else if (avatar) animateAvatar(dt);
    updateRim(head);

    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    running = true;
    timer.reset(); // évite un saut après une pause
    timer.update();
    tick();
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  // Pause du rendu quand l'onglet n'est pas visible
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  if (!document.hidden) start();

  return { setPointer, setActivity, setFocus, setActivityOverride, setChatMode, setTalking, getHeadScreen };
}
