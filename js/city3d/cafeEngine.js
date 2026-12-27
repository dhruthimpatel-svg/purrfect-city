/**
 * Interactive 3D Cat Café!
 * Calming activity: brew your own cozy mug (drink, mug colour, latte foam art)
 * with rising steam wisps, and gently pet the purring café cat (zero scores, zero timers!).
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createPlayerPinkCat } from './playerCat.js';
import { createPlasterTexture, createTabbyFurTexture, createWoodTexture } from './textures.js';

export const CAFE_OPTIONS = {
  drinks: [
    { id: 'matcha', label: 'Matcha Latte', liquidHex: '#9ac98f', foamHex: '#e8f4e2' },
    { id: 'strawberry', label: 'Strawberry Milk', liquidHex: '#f5b3c4', foamHex: '#fff0f4' },
    { id: 'caramel', label: 'Caramel Coffee', liquidHex: '#b37a4e', foamHex: '#f7ebd8' },
    { id: 'chamomile', label: 'Honey Tea', liquidHex: '#f2cf7c', foamHex: '#fff8e3' },
    { id: 'cocoa', label: 'Cozy Cocoa', liquidHex: '#7d5440', foamHex: '#f2e4d6' },
  ],
  mugs: [
    { id: 'cream', label: 'Cream', hex: 0xfff6e8 },
    { id: 'blush', label: 'Blush', hex: 0xf5c4d2 },
    { id: 'mint', label: 'Mint', hex: 0xb5dec5 },
    { id: 'lavender', label: 'Lavender', hex: 0xcfc0ed },
    { id: 'butter', label: 'Butter', hex: 0xfce79c },
    { id: 'sky', label: 'Sky', hex: 0xb5d6f0 },
  ],
  art: [
    { id: 'paw', label: 'Paw print' },
    { id: 'heart', label: 'Heart' },
    { id: 'cat', label: 'Cat face' },
    { id: 'leaf', label: 'Leaf' },
  ],
};

function findDrink(id) {
  return CAFE_OPTIONS.drinks.find((d) => d.id === id) || CAFE_OPTIONS.drinks[0];
}
function findMugHex(id) {
  return CAFE_OPTIONS.mugs.find((m) => m.id === id)?.hex ?? 0xfff6e8;
}

let cafeAudioCtx = null;
function playSoftPurrSound(muted = false) {
  if (muted) return;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!cafeAudioCtx) cafeAudioCtx = new AudioCtor();
    if (cafeAudioCtx.state === 'suspended') cafeAudioCtx.resume();
    const now = cafeAudioCtx.currentTime;
    const osc = cafeAudioCtx.createOscillator();
    const lfo = cafeAudioCtx.createOscillator();
    const lfoGain = cafeAudioCtx.createGain();
    const gain = cafeAudioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(52, now);
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(22, now);
    lfoGain.gain.setValueAtTime(0.04, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    osc.connect(gain);
    gain.connect(cafeAudioCtx.destination);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.75);
    osc.stop(now + 0.75);
  } catch {
    // ignore audio block errors
  }
}

function playClinkSound(muted = false) {
  if (muted) return;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!cafeAudioCtx) cafeAudioCtx = new AudioCtor();
    if (cafeAudioCtx.state === 'suspended') cafeAudioCtx.resume();
    const now = cafeAudioCtx.currentTime;
    const osc = cafeAudioCtx.createOscillator();
    const gain = cafeAudioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.12);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(cafeAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {
    // ignore audio errors
  }
}

function createLatteArtTexture(drinkId, artId) {
  const drink = findDrink(drinkId);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = drink.liquidHex;
  ctx.fillRect(0, 0, 256, 256);

  // Outer creamy ring
  ctx.strokeStyle = drink.foamHex;
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = drink.foamHex;
  if (artId === 'heart') {
    ctx.beginPath();
    ctx.moveTo(128, 182);
    ctx.bezierCurveTo(46, 132, 68, 66, 128, 108);
    ctx.bezierCurveTo(188, 66, 210, 132, 128, 182);
    ctx.fill();
  } else if (artId === 'paw') {
    ctx.beginPath();
    ctx.ellipse(128, 146, 40, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    [
      [82, 98],
      [112, 78],
      [144, 78],
      [174, 98],
    ].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (artId === 'cat') {
    // Head + ears
    ctx.beginPath();
    ctx.arc(128, 136, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(86, 110);
    ctx.lineTo(90, 68);
    ctx.lineTo(116, 94);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(170, 110);
    ctx.lineTo(166, 68);
    ctx.lineTo(140, 94);
    ctx.fill();
    ctx.fillStyle = drink.liquidHex;
    ctx.beginPath();
    ctx.arc(110, 132, 6, 0, Math.PI * 2);
    ctx.arc(146, 132, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(128, 144, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Cozy botanical leaf latte art
    for (let i = 0; i < 4; i++) {
      const y = 84 + i * 26;
      const w = 44 - Math.abs(i - 1.5) * 10;
      ctx.beginPath();
      ctx.ellipse(128 - w * 0.52, y, w * 0.58, 13, -0.35, 0, Math.PI * 2);
      ctx.ellipse(128 + w * 0.52, y, w * 0.58, 13, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = drink.foamHex;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(128, 66);
    ctx.lineTo(128, 188);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSleepyCafeCat() {
  const g = new THREE.Group();
  const furTex = createTabbyFurTexture('#f2e2c8', '#d4b48c', '#fff7ea');
  const furMat = new THREE.MeshStandardMaterial({ map: furTex, roughness: 0.85 });
  const earPink = new THREE.MeshStandardMaterial({ color: 0xf4c2cc, roughness: 0.8 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x4b352a, roughness: 0.3 });

  // Cushion
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.74, 0.2, 22),
    new THREE.MeshStandardMaterial({ color: 0xe6a8b8, roughness: 0.92 })
  );
  cushion.position.y = 0.1;
  cushion.receiveShadow = true;
  cushion.castShadow = true;
  g.add(cushion);

  // Curled loaf body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), furMat);
  body.scale.set(1.22, 0.72, 0.94);
  body.position.set(0, 0.35, 0);
  body.castShadow = true;
  g.add(body);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), furMat);
  head.position.set(0.32, 0.44, 0.14);
  head.castShadow = true;
  g.add(head);

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 8), furMat);
    ear.position.set(0.3 + s * 0.13, 0.68, 0.12);
    ear.rotation.z = -s * 0.25;
    g.add(ear);
    const inn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 6), earPink);
    inn.position.set(0.3 + s * 0.13, 0.67, 0.18);
    inn.rotation.z = -s * 0.25;
    g.add(inn);

    // Closed happy sleepy eyes
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), eyeMat);
    eye.position.set(0.32 + s * 0.1, 0.46, 0.4);
    eye.rotation.z = s * 0.18;
    g.add(eye);
  }
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xe08aa0 })
  );
  nose.position.set(0.32, 0.4, 0.41);
  g.add(nose);

  const tail = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.075, 8, 18, Math.PI * 1.1),
    furMat
  );
  tail.rotation.x = Math.PI / 2;
  tail.rotation.z = 2.0;
  tail.position.set(-0.08, 0.28, 0.08);
  g.add(tail);

  return { group: g, body, head };
}

export function createCafeEngine({
  hostEl,
  initialDrink,
  lowDetail = false,
  reducedMotion = false,
  muted = false,
  onPetCat,
}) {
  let isDisposed = false;
  let isReducedMotion = reducedMotion;
  let isMuted = muted;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !lowDetail, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  const width = hostEl.clientWidth || window.innerWidth;
  const height = hostEl.clientHeight || 600;
  renderer.setPixelRatio(lowDetail ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !lowDetail;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  hostEl.innerHTML = '';
  hostEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xfaede0);
  scene.fog = new THREE.FogExp2(0xfaede0, 0.022);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
  camera.position.set(0.4, 2.95, 5.2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0.25, 1.35, -0.2);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.6;
  controls.maxDistance = 8.5;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.update();

  scene.add(new THREE.HemisphereLight(0xfff4e4, 0x997055, 1.4));
  const sun = new THREE.DirectionalLight(0xffe1b0, 1.65);
  sun.position.set(-4, 6, 4);
  sun.castShadow = !lowDetail;
  scene.add(sun);

  // Enclosed warm blush-and-cream café walls
  const floorTex = createWoodTexture('#b8895e', '#7e5936', 8);
  floorTex.repeat.set(3, 3);
  const wallMat = new THREE.MeshStandardMaterial({
    map: createPlasterTexture(),
    color: 0xfbeee4,
    roughness: 0.92,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#8f6440', '#5e3d24', 2),
    roughness: 0.8,
  });

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.24, 11),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.84 })
  );
  floor.position.y = -0.12;
  floor.receiveShadow = true;
  scene.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 0.34), wallMat);
  backWall.position.set(0, 3, -3.5);
  scene.add(backWall);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.34, 6, 11), wallMat);
  leftWall.position.set(-6.8, 3, 1.8);
  scene.add(leftWall);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.34, 6, 11), wallMat);
  rightWall.position.set(6.8, 3, 1.8);
  scene.add(rightWall);

  // Blush wainscot paneling
  const wainscot = new THREE.Mesh(
    new THREE.BoxGeometry(13.8, 1.25, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xf5d6d9, roughness: 0.88 })
  );
  wainscot.position.set(0, 0.62, -3.3);
  scene.add(wainscot);

  // Back espresso bar shelf + brackets + pastel mugs
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 0.65), woodMat);
  shelf.position.set(-0.2, 2.55, -2.95);
  scene.add(shelf);
  for (const bx of [-1.85, -0.2, 1.45]) {
    const vBrk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.3, 0.11), woodMat);
    vBrk.position.set(bx, 2.35, -3.26);
    scene.add(vBrk);
    const dBrk = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.52), woodMat);
    dBrk.position.set(bx, 2.47, -3.0);
    scene.add(dBrk);
  }
  [0xf7c2d0, 0xbfe3cd, 0xffe4a1, 0xcab8eb].forEach((c, i) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.26, 12),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })
    );
    m.position.set(-1.35 + i * 0.78, 2.74, -2.92);
    scene.add(m);
  });

  // Round marble-and-oak café table in center
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.9, 14), woodMat);
  tableLeg.position.set(0, 0.45, 0);
  tableLeg.castShadow = true;
  scene.add(tableLeg);
  const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.84, 0.1, 22), woodMat);
  tableBase.position.set(0, 0.05, 0);
  scene.add(tableBase);
  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.66, 1.62, 0.12, 36),
    new THREE.MeshStandardMaterial({ color: 0xfffaf3, roughness: 0.3 })
  );
  tableTop.position.set(0, 0.94, 0);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  scene.add(tableTop);

  // Hero ceramic mug + saucer + crisp latte art foam surface!
  const mugGroup = new THREE.Group();
  mugGroup.position.set(-0.62, 1.005, 0.24);
  scene.add(mugGroup);

  const saucer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.54, 0.07, 26),
    new THREE.MeshStandardMaterial({ color: 0xfff5e8, roughness: 0.3 })
  );
  saucer.position.y = 0.04;
  saucer.receiveShadow = true;
  mugGroup.add(saucer);

  const mugMat = new THREE.MeshStandardMaterial({ color: findMugHex(initialDrink.mug), roughness: 0.28 });
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.41, 0.62, 26), mugMat);
  mugBody.position.y = 0.38;
  mugBody.castShadow = true;
  mugGroup.add(mugBody);

  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 10, 18, Math.PI * 1.15), mugMat);
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(0.46, 0.38, 0);
  mugGroup.add(mugHandle);

  let latteTex = createLatteArtTexture(initialDrink.drink, initialDrink.art);
  const latteTop = new THREE.Mesh(
    new THREE.CircleGeometry(0.43, 26),
    new THREE.MeshStandardMaterial({ map: latteTex, roughness: 0.5 })
  );
  latteTop.rotation.x = -Math.PI / 2;
  latteTop.position.y = 0.695;
  mugGroup.add(latteTop);

  // Cozy rising steam puffs
  const steamGroup = new THREE.Group();
  mugGroup.add(steamGroup);
  const steams = [];
  const steamGeo = new THREE.SphereGeometry(0.095, 10, 8);
  for (let i = 0; i < 5; i++) {
    const smat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false });
    const sm = new THREE.Mesh(steamGeo, smat);
    steamGroup.add(sm);
    steams.push({ mesh: sm, mat: smat, phase: i * 0.2 });
  }

  function updateDrink(cfg, { playSound = false } = {}) {
    mugMat.color.setHex(findMugHex(cfg.mug));
    latteTex.dispose();
    latteTex = createLatteArtTexture(cfg.drink, cfg.art);
    latteTop.material.map = latteTex;
    latteTop.material.needsUpdate = true;
    if (playSound) playClinkSound(isMuted);
  }

  // Sleepy cream café cat right on the table cushion (click to pet!)
  const cafeCat = buildSleepyCafeCat();
  cafeCat.group.position.set(0.88, 1.005, -0.32);
  cafeCat.group.rotation.y = -0.35;
  cafeCat.group.scale.setScalar(0.82);
  scene.add(cafeCat.group);

  // Visiting spec-free pink cat cheering beside the table
  const myCat = createPlayerPinkCat();
  myCat.setHaloVisible(false);
  myCat.group.position.set(-2.05, 0.02, 0.45);
  myCat.group.rotation.y = 0.72;
  myCat.group.scale.setScalar(1.1);
  scene.add(myCat.group);

  let purrAnim = 0;
  function petCat() {
    playSoftPurrSound(isMuted);
    if (!isReducedMotion) purrAnim = 1.0;
    if (typeof onPetCat === 'function') onPetCat();
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const onPointerUp = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.intersectObject(cafeCat.group, true).length > 0) {
      petCat();
    }
  };
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  const handleResize = () => {
    if (isDisposed) return;
    const w = hostEl.clientWidth || window.innerWidth;
    const h = hostEl.clientHeight || 600;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', handleResize);

  const clock = new THREE.Clock();
  let simTime = 0;
  let rafId = 0;

  function tick() {
    if (isDisposed) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!isReducedMotion) simTime += dt;

    myCat.animate(simTime, false, isReducedMotion);

    // Gentle breathing + happy purr wiggle on café cat
    if (purrAnim > 0) purrAnim = Math.max(0, purrAnim - dt * 1.4);
    const breath = isReducedMotion ? 0 : Math.sin(simTime * 1.8) * 0.025;
    cafeCat.body.scale.set(1.22 + breath, 0.72 + breath, 0.94);
    cafeCat.head.position.y = 0.44 + Math.sin(purrAnim * Math.PI * 3) * 0.04;
    cafeCat.head.rotation.z = Math.sin(purrAnim * Math.PI * 4) * 0.14;

    // Gentle rising steam wisps
    for (const s of steams) {
      const p = ((simTime * 0.34 + s.phase) % 1);
      s.mesh.position.set(
        Math.sin(p * Math.PI * 2 + s.phase * 10) * 0.14,
        0.78 + p * 0.95,
        Math.cos(p * Math.PI * 2) * 0.08
      );
      s.mesh.scale.setScalar(0.6 + p * 1.15);
      s.mat.opacity = isReducedMotion ? 0 : Math.sin(p * Math.PI) * 0.38;
    }

    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }
  tick();

  return {
    updateDrink,
    petCat,
    setMuted(m) {
      isMuted = Boolean(m);
    },
    setReducedMotion(val) {
      isReducedMotion = Boolean(val);
    },
    dispose() {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      latteTex.dispose();
      controls.dispose();
      renderer.dispose();
      hostEl.innerHTML = '';
    },
  };
}
