/**
 * Interactive 3D Sunlit Garden Cat Pool!
 * Your spec-free pink cat swims, splashes (with water droplets, ripples & gentle Web Audio plop),
 * wears an optional pastel donut floatie, and nudges cute floating toys around the pool.
 * Zero scores, zero timers — pure cozy relaxation!
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createPlayerPinkCat } from './playerCat.js';

const POOL_HALF_X = 3.15;
const POOL_HALF_Z = 2.15;
const WATER_Y = 0.0;

/**
 * Tiny offline Web Audio API soft water splash sound (no audio files needed).
 */
let audioCtx = null;
function playSoftSplashSound(muted = false) {
  if (muted) return;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const duration = 0.28;
    const bufSize = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.exp(-i / (bufSize * 0.26));
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + duration);
    filter.Q.value = 1.4;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(now);

    // Cute bubbly plop tone
    const osc = audioCtx.createOscillator();
    const oscGain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.11);
    oscGain.gain.setValueAtTime(0.06, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(oscGain);
    oscGain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } catch {
    // ignore audio block errors
  }
}

function createPoolTileTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c4edf0';
  ctx.fillRect(0, 0, 256, 256);

  const tiles = 8;
  const sz = 256 / tiles;
  const palette = ['#7ccfd6', '#8cd9de', '#6ec4cc', '#99e0e3', '#80d4da'];
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      ctx.fillStyle = palette[(x * 3 + y * 5) % palette.length];
      ctx.fillRect(x * sz + 2, y * sz + 2, sz - 4, sz - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBeachBallTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const cols = ['#fff8f0', '#f79ab2', '#fff8f0', '#82c8eb', '#fff8f0', '#ffe078'];
  const w = c.width / cols.length;
  cols.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(i * w, 0, w, c.height);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRubberDuck() {
  const g = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.32 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xf78c40, roughness: 0.42 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.2 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), yellow);
  body.scale.set(1.22, 0.85, 0.92);
  body.position.set(0, 0.08, 0);
  g.add(body);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 8), yellow);
  tail.position.set(-0.26, 0.16, 0);
  tail.rotation.z = 0.82;
  g.add(tail);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), yellow);
  head.position.set(0.16, 0.29, 0);
  g.add(head);

  const beak = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), orange);
  beak.scale.set(1.3, 0.55, 0.85);
  beak.position.set(0.32, 0.26, 0);
  g.add(beak);

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), eyeMat);
    eye.position.set(0.26, 0.33, s * 0.085);
    g.add(eye);
  }
  return g;
}

function buildBeachBall() {
  const g = new THREE.Group();
  const ballTex = createBeachBallTexture();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 20, 16),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.26 })
  );
  sphere.position.y = 0.16;
  g.add(sphere);
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
  );
  cap.position.y = 0.46;
  g.add(cap);
  return { group: g, dispose: () => ballTex.dispose() };
}

function buildFishRing() {
  const g = new THREE.Group();
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x9cd6f5, roughness: 0.28 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfff5e8, roughness: 0.32 });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 12, 24), ringMat);
  torus.rotation.x = Math.PI / 2;
  torus.position.y = 0.06;
  g.add(torus);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const stripe = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), stripeMat);
    stripe.scale.set(0.6, 1, 1.05);
    stripe.position.set(Math.cos(a) * 0.32, 0.06, Math.sin(a) * 0.32);
    stripe.rotation.y = -a;
    g.add(stripe);
  }
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 4), new THREE.MeshStandardMaterial({ color: 0xffb396 }));
  fin.scale.z = 0.35;
  fin.rotation.z = Math.PI / 2;
  fin.position.set(-0.46, 0.09, 0);
  g.add(fin);
  return g;
}

function buildLotusFlower() {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.03, 18, 1, false, 0.3, Math.PI * 1.85),
    new THREE.MeshStandardMaterial({ color: 0x6bb87d, roughness: 0.65 })
  );
  pad.position.y = 0.015;
  g.add(pad);
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xfac3d6, roughness: 0.45 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 6), petalMat);
    p.scale.z = 0.4;
    p.position.set(Math.cos(a) * 0.12, 0.09, Math.sin(a) * 0.12);
    p.rotation.order = 'YXZ';
    p.rotation.y = -a + Math.PI / 2;
    p.rotation.x = 0.65;
    g.add(p);
  }
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe485, roughness: 0.5 })
  );
  core.position.y = 0.1;
  g.add(core);
  return g;
}

export function createPoolEngine({
  hostEl,
  lowDetail = false,
  reducedMotion = false,
  muted = false,
  floatieOn = true,
  onSplash,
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
  scene.background = new THREE.Color(0xccebf7);
  scene.fog = new THREE.FogExp2(0xd8f0f7, 0.018);

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 80);
  camera.position.set(0, 5.2, 7.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.1, -0.1);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 4.2;
  controls.maxDistance = 14;
  controls.minPolarAngle = Math.PI * 0.16;
  controls.maxPolarAngle = Math.PI * 0.45;
  controls.update();

  scene.add(new THREE.HemisphereLight(0xdff5ff, 0xa89274, 1.38));
  const sun = new THREE.DirectionalLight(0xfff0c8, 1.9);
  sun.position.set(-5, 8, 5);
  sun.castShadow = !lowDetail;
  scene.add(sun);

  // Soft sunlit grass meadow beyond the cream pool deck
  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: 0xaad69b, roughness: 0.96 })
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.05;
  meadow.receiveShadow = true;
  scene.add(meadow);

  // Cream travertine pool terrace slabs with subtle warm stone tile texture
  const deckTileCanvas = document.createElement('canvas');
  deckTileCanvas.width = 256;
  deckTileCanvas.height = 256;
  const dctx = deckTileCanvas.getContext('2d');
  dctx.fillStyle = '#f8ede0';
  dctx.fillRect(0, 0, 256, 256);
  dctx.strokeStyle = 'rgba(186, 160, 130, 0.35)';
  dctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    dctx.beginPath(); dctx.moveTo(i, 0); dctx.lineTo(i, 256); dctx.stroke();
    dctx.beginPath(); dctx.moveTo(0, i); dctx.lineTo(256, i); dctx.stroke();
  }
  const deckTileTex = new THREE.CanvasTexture(deckTileCanvas);
  deckTileTex.wrapS = deckTileTex.wrapT = THREE.RepeatWrapping;
  deckTileTex.repeat.set(3, 2.5);
  deckTileTex.colorSpace = THREE.SRGBColorSpace;

  const deckMat = new THREE.MeshStandardMaterial({ map: deckTileTex, roughness: 0.78 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.62 });
  const outerW = POOL_HALF_X * 2 + 2.8;
  const outerD = POOL_HALF_Z * 2 + 2.6;
  const holeW = POOL_HALF_X * 2 + 0.35;
  const holeD = POOL_HALF_Z * 2 + 0.35;

  const sideThicknessX = (outerW - holeW) / 2;
  const sideThicknessZ = (outerD - holeD) / 2;

  const makeSlab = (w, d, x, z, h = 0.24, mat = deckMat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, h / 2 - 0.04, z);
    m.receiveShadow = true;
    m.castShadow = true;
    scene.add(m);
    return m;
  };
  makeSlab(outerW, sideThicknessZ, 0, -(holeD + sideThicknessZ) / 2);
  makeSlab(outerW, sideThicknessZ, 0, (holeD + sideThicknessZ) / 2);
  makeSlab(sideThicknessX, holeD, -(holeW + sideThicknessX) / 2, 0);
  makeSlab(sideThicknessX, holeD, (holeW + sideThicknessX) / 2, 0);

  // Crisp rounded white coping border around the water
  makeSlab(holeW + 0.38, 0.24, 0, -(holeD + 0.14) / 2, 0.28, rimMat);
  makeSlab(holeW + 0.38, 0.24, 0, (holeD + 0.14) / 2, 0.28, rimMat);
  makeSlab(0.24, holeD + 0.2, -(holeW + 0.14) / 2, 0, 0.28, rimMat);
  makeSlab(0.24, holeD + 0.2, (holeW + 0.14) / 2, 0, 0.28, rimMat);

  // Mosaic pool floor & inner tiled walls
  const poolTileTex = createPoolTileTexture();
  const tileMat = new THREE.MeshStandardMaterial({ map: poolTileTex, roughness: 0.5 });
  const poolBottom = new THREE.Mesh(new THREE.PlaneGeometry(holeW, holeD), tileMat);
  poolBottom.rotation.x = -Math.PI / 2;
  poolBottom.position.y = -0.82;
  poolBottom.receiveShadow = true;
  scene.add(poolBottom);

  const wallBack = new THREE.Mesh(new THREE.PlaneGeometry(holeW, 1.05), tileMat);
  wallBack.position.set(0, -0.32, -holeD / 2 + 0.02);
  scene.add(wallBack);
  const wallFront = new THREE.Mesh(new THREE.PlaneGeometry(holeW, 1.05), tileMat);
  wallFront.rotation.y = Math.PI;
  wallFront.position.set(0, -0.32, holeD / 2 - 0.02);
  scene.add(wallFront);
  const wallLeft = new THREE.Mesh(new THREE.PlaneGeometry(holeD, 1.05), tileMat);
  wallLeft.rotation.y = Math.PI / 2;
  wallLeft.position.set(-holeW / 2 + 0.02, -0.32, 0);
  scene.add(wallLeft);
  const wallRight = new THREE.Mesh(new THREE.PlaneGeometry(holeD, 1.05), tileMat);
  wallRight.rotation.y = -Math.PI / 2;
  wallRight.position.set(holeW / 2 - 0.02, -0.32, 0);
  scene.add(wallRight);

  // Sparkling translucent aqua water plane (raycastable for tap-to-swim!)
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x57c8e0,
    transparent: true,
    opacity: 0.62,
    roughness: 0.14,
    metalness: 0.12,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(holeW, holeD, 24, 16), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = WATER_Y;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);
  const waterBasePos = waterMesh.geometry.attributes.position.array.slice();

  // Cute poolside details: closed striped beach umbrella, lounge towel, ladder, flower hedges
  const makeUmbrella = (x, z) => {
    const ug = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.06, 1.95, 10),
      new THREE.MeshStandardMaterial({ color: 0xa67a52, roughness: 0.72 })
    );
    pole.position.y = 0.96;
    ug.add(pole);

    // Smooth closed striped dome canopy via CanvasTexture
    const uCanvas = document.createElement('canvas');
    uCanvas.width = 256;
    uCanvas.height = 64;
    const uctx = uCanvas.getContext('2d');
    for (let i = 0; i < 8; i++) {
      uctx.fillStyle = i % 2 === 0 ? '#f497a8' : '#fff8ee';
      uctx.fillRect(i * 32, 0, 32, 64);
    }
    const uTex = new THREE.CanvasTexture(uCanvas);
    uTex.colorSpace = THREE.SRGBColorSpace;
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.32, 0.56, 24),
      new THREE.MeshStandardMaterial({ map: uTex, roughness: 0.68 })
    );
    canopy.position.y = 1.88;
    canopy.castShadow = true;
    ug.add(canopy);

    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff2d6, roughness: 0.45 })
    );
    knob.position.y = 2.18;
    ug.add(knob);

    ug.position.set(x, 0.2, z);
    ug.rotation.z = -0.14;
    scene.add(ug);
    return () => uTex.dispose();
  };
  const disposeUmbrellaTex = makeUmbrella(4.05, -2.55);

  // Pastel striped towel on deck
  const towel = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.04, 0.92),
    new THREE.MeshStandardMaterial({ color: 0xffd2de, roughness: 0.9 })
  );
  towel.position.set(2.35, 0.22, -2.95);
  towel.receiveShadow = true;
  scene.add(towel);

  // Chrome pool ladder dipping into the right side
  const ladderMat = new THREE.MeshStandardMaterial({ color: 0xe6edf2, roughness: 0.22, metalness: 0.75 });
  for (const lz of [-0.36, 0.36]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 8), ladderMat);
    rail.position.set(POOL_HALF_X + 0.24, 0.12, lz);
    scene.add(rail);
  }
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.76, 8), ladderMat);
  handleBar.rotation.x = Math.PI / 2;
  handleBar.position.set(POOL_HALF_X + 0.24, 0.78, 0);
  scene.add(handleBar);

  // Garden hedges & flower blossoms cleanly outside the cream pool deck border
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x76b06b, roughness: 0.88 });
  const blossomCols = [0xffc4d6, 0xffe89e, 0xd8c8f5, 0xfff5ec];
  const bushSpots = [
    [-5.45, -3.75, 0.88],
    [-3.45, -4.4, 0.92],
    [-1.25, -4.45, 0.88],
    [1.15, -4.45, 0.9],
    [3.35, -4.35, 0.86],
    [5.45, -3.7, 0.85],
    [5.72, -1.65, 0.82],
    [5.75, 0.65, 0.8],
    [-5.72, -1.1, 0.82],
    [-5.72, 1.15, 0.8],
  ];
  bushSpots.forEach(([bx, bz, s], idx) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.72 * s, 12, 10), bushMat);
    b.scale.set(1.2, 0.85, 1.0);
    b.position.set(bx, 0.36 * s, bz);
    b.castShadow = true;
    scene.add(b);
    for (let f = 0; f < 3; f++) {
      const fa = (f / 3) * Math.PI * 2 + idx;
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 8, 6),
        new THREE.MeshStandardMaterial({ color: blossomCols[(idx + f) % blossomCols.length], roughness: 0.6 })
      );
      fl.position.set(bx + Math.cos(fa) * 0.42 * s, 0.62 * s + (f % 2) * 0.08, bz + Math.sin(fa) * 0.34 * s);
      scene.add(fl);
    }
  });

  // Floating toys with cozy bob + velocity nudging!
  const beachBuilt = buildBeachBall();
  const toyDefs = [
    { id: 'duck', name: 'Rubber duck', mesh: buildRubberDuck(), x: 1.55, z: -0.95, r: 0.34 },
    { id: 'ball', name: 'Beach ball', mesh: beachBuilt.group, x: -1.45, z: -0.7, r: 0.36 },
    { id: 'ring', name: 'Fish floatie', mesh: buildFishRing(), x: 1.8, z: 1.05, r: 0.44 },
    { id: 'lotus', name: 'Lotus blossom', mesh: buildLotusFlower(), x: -1.65, z: 1.15, r: 0.34 },
  ];
  const toys = toyDefs.map((td, idx) => {
    td.mesh.position.set(td.x, WATER_Y, td.z);
    if (td.id === 'duck') td.mesh.rotation.y = -1.95;
    td.mesh.traverse((o) => {
      o.userData.toyId = td.id;
    });
    scene.add(td.mesh);
    return { ...td, vx: 0, vz: 0, phase: idx * 1.6, bounce: 0 };
  });

  // Your playable spec-free swimming pink cat!
  const myCat = createPlayerPinkCat();
  myCat.setHaloVisible(false);
  myCat.group.position.set(0, -0.1, 0.25);
  myCat.group.scale.setScalar(1.08);
  scene.add(myCat.group);

  // Cute optional pastel yellow-and-pink donut floatie right around the cat!
  const floatieGroup = new THREE.Group();
  const floatieRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.115, 14, 28),
    new THREE.MeshStandardMaterial({ color: 0xffe49c, roughness: 0.28 })
  );
  floatieRing.rotation.x = Math.PI / 2;
  floatieGroup.add(floatieRing);
  const floatieIcing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.095, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xf7a8c2, roughness: 0.36 })
  );
  floatieIcing.rotation.x = Math.PI / 2;
  floatieIcing.position.y = 0.04;
  floatieGroup.add(floatieIcing);
  floatieGroup.position.set(0, 0.17, 0.02);
  floatieGroup.visible = Boolean(floatieOn);
  myCat.group.add(floatieGroup);

  // Expanding water ripple rings + sparkling splash droplets
  const ripples = [];
  const droplets = [];
  const rippleGeo = new THREE.RingGeometry(0.18, 0.26, 28);
  const dropGeo = new THREE.SphereGeometry(0.065, 8, 6);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xeafaff, transparent: true, opacity: 0.9 });

  function spawnRipple(x, z, startScale = 0.6, maxScale = 3.2) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const m = new THREE.Mesh(rippleGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, WATER_Y + 0.025, z);
    m.scale.setScalar(startScale);
    scene.add(m);
    ripples.push({ mesh: m, mat, scale: startScale, maxScale, life: 1 });
  }

  let catHop = 0;
  function triggerSplash(x = myCat.group.position.x, z = myCat.group.position.z, hop = true) {
    playSoftSplashSound(isMuted);
    spawnRipple(x, z, 0.55, 3.8);
    spawnRipple(x, z, 0.25, 2.5);
    if (hop && !isReducedMotion) catHop = 1.0;

    if (!isReducedMotion) {
      const count = lowDetail ? 10 : 18;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.35;
        const speed = 1.2 + Math.random() * 1.4;
        const d = new THREE.Mesh(dropGeo, dropMat);
        d.position.set(x + Math.cos(a) * 0.18, WATER_Y + 0.14, z + Math.sin(a) * 0.18);
        scene.add(d);
        droplets.push({
          mesh: d,
          vx: Math.cos(a) * speed,
          vy: 2.3 + Math.random() * 1.8,
          vz: Math.sin(a) * speed,
          life: 1.0,
        });
      }
    }
    if (typeof onSplash === 'function') onSplash();
  }

  function scatterToys() {
    playSoftSplashSound(isMuted);
    for (const toy of toys) {
      const a = Math.random() * Math.PI * 2;
      toy.vx += Math.cos(a) * 2.1;
      toy.vz += Math.sin(a) * 2.1;
      toy.bounce = 1.0;
      spawnRipple(toy.mesh.position.x, toy.mesh.position.z, 0.45, 2.2);
    }
  }

  // Movement: WASD / Arrow keys + tap-to-swim + Space to splash!
  const keys = new Set();
  let swimTarget = null;
  let lastWakeTimer = 0;

  const onKeyDown = (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key)) {
      e.preventDefault();
      keys.add(e.key.toLowerCase());
      swimTarget = null;
    } else if (e.code === 'Space') {
      e.preventDefault();
      triggerSplash();
    }
  };
  const onKeyUp = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = null;

  const onPointerDown = (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    if (!downPos) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 8) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    // Clicking directly on a toy gives it a playful nudge & splash!
    const toyMeshes = toys.map((t) => t.mesh);
    const toyHits = raycaster.intersectObjects(toyMeshes, true);
    if (toyHits.length > 0) {
      const id = toyHits[0].object.userData.toyId;
      const toy = toys.find((t) => t.id === id);
      if (toy) {
        const dx = toy.mesh.position.x - myCat.group.position.x;
        const dz = toy.mesh.position.z - myCat.group.position.z;
        const len = Math.hypot(dx, dz) || 1;
        toy.vx += (dx / len) * 2.5;
        toy.vz += (dz / len) * 2.5;
        toy.bounce = 1.0;
        triggerSplash(toy.mesh.position.x, toy.mesh.position.z, false);
        return;
      }
    }

    // Otherwise clicking anywhere on the water swims smoothly over there!
    const waterHits = raycaster.intersectObject(waterMesh, false);
    if (waterHits.length > 0) {
      const p = waterHits[0].point;
      swimTarget = {
        x: THREE.MathUtils.clamp(p.x, -POOL_HALF_X + 0.55, POOL_HALF_X - 0.55),
        z: THREE.MathUtils.clamp(p.z, -POOL_HALF_Z + 0.55, POOL_HALF_Z - 0.55),
      };
      spawnRipple(swimTarget.x, swimTarget.z, 0.35, 1.8);
    }
  };
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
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

    // Gentle animated water waves
    if (!isReducedMotion && !lowDetail) {
      const posArr = waterMesh.geometry.attributes.position.array;
      for (let i = 0; i < posArr.length; i += 3) {
        const bx = waterBasePos[i];
        const by = waterBasePos[i + 1];
        posArr[i + 2] =
          Math.sin(bx * 1.4 + simTime * 2.1) * 0.025 + Math.cos(by * 1.8 + simTime * 1.7) * 0.02;
      }
      waterMesh.geometry.attributes.position.needsUpdate = true;
    }

    // Swimming movement (WASD / Arrow keys / click target)
    let moveX = 0;
    let moveZ = 0;
    if (keys.has('arrowleft') || keys.has('a')) moveX -= 1;
    if (keys.has('arrowright') || keys.has('d')) moveX += 1;
    if (keys.has('arrowup') || keys.has('w')) moveZ -= 1;
    if (keys.has('arrowdown') || keys.has('s')) moveZ += 1;

    if (moveX === 0 && moveZ === 0 && swimTarget) {
      const dx = swimTarget.x - myCat.group.position.x;
      const dz = swimTarget.z - myCat.group.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.14) {
        swimTarget = null;
      } else {
        moveX = dx / d;
        moveZ = dz / d;
      }
    }

    const isMoving = moveX !== 0 || moveZ !== 0;
    if (isMoving) {
      const len = Math.hypot(moveX, moveZ) || 1;
      const speed = 2.65;
      myCat.group.position.x = THREE.MathUtils.clamp(
        myCat.group.position.x + (moveX / len) * speed * dt,
        -POOL_HALF_X + 0.52,
        POOL_HALF_X - 0.52
      );
      myCat.group.position.z = THREE.MathUtils.clamp(
        myCat.group.position.z + (moveZ / len) * speed * dt,
        -POOL_HALF_Z + 0.52,
        POOL_HALF_Z - 0.52
      );
      const targetRot = Math.atan2(moveX, moveZ);
      let diff = targetRot - myCat.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      myCat.group.rotation.y += diff * Math.min(1, dt * 8);

      lastWakeTimer += dt;
      if (lastWakeTimer > 0.24) {
        lastWakeTimer = 0;
        spawnRipple(myCat.group.position.x, myCat.group.position.z, 0.45, 2.0);
      }
    }

    // Happy splash hop + gentle swimming bob
    if (catHop > 0) {
      catHop = Math.max(0, catHop - dt * 2.6);
    }
    const hopOffset = Math.sin(catHop * Math.PI) * 0.42;
    const swimBob = isReducedMotion ? 0 : Math.sin(simTime * (isMoving ? 4.2 : 2.2)) * 0.045;
    myCat.group.position.y = -0.1 + swimBob + hopOffset;
    myCat.animate(simTime, isMoving, isReducedMotion);

    // Floating toys physics-lite bumping + bobbing
    for (const toy of toys) {
      const p = toy.mesh.position;
      // Nudge away smoothly if the pink cat swims into the toy
      const dx = p.x - myCat.group.position.x;
      const dz = p.z - myCat.group.position.z;
      const d = Math.hypot(dx, dz);
      const minD = toy.r + 0.56;
      if (d < minD && d > 0.001) {
        const push = (minD - d) * 3.4;
        toy.vx += (dx / d) * push;
        toy.vz += (dz / d) * push;
        toy.bounce = Math.max(toy.bounce, 0.45);
        p.x += (dx / d) * (minD - d) * 0.6;
        p.z += (dz / d) * (minD - d) * 0.6;
        spawnRipple(p.x, p.z, 0.35, 1.9);
      }

      p.x += toy.vx * dt;
      p.z += toy.vz * dt;
      toy.vx *= Math.pow(0.18, dt);
      toy.vz *= Math.pow(0.18, dt);

      // Gentle bounce off pool walls
      const bx = POOL_HALF_X - toy.r - 0.14;
      const bz = POOL_HALF_Z - toy.r - 0.14;
      if (p.x < -bx) {
        p.x = -bx;
        toy.vx = Math.abs(toy.vx) * 0.65;
      } else if (p.x > bx) {
        p.x = bx;
        toy.vx = -Math.abs(toy.vx) * 0.65;
      }
      if (p.z < -bz) {
        p.z = -bz;
        toy.vz = Math.abs(toy.vz) * 0.65;
      } else if (p.z > bz) {
        p.z = bz;
        toy.vz = -Math.abs(toy.vz) * 0.65;
      }

      if (toy.bounce > 0) toy.bounce = Math.max(0, toy.bounce - dt * 2.2);
      const bob = isReducedMotion ? 0 : Math.sin(simTime * 2.1 + toy.phase) * 0.035;
      p.y = WATER_Y + bob + Math.sin(toy.bounce * Math.PI) * 0.22;
      if (!isReducedMotion) {
        toy.mesh.rotation.y += dt * (toy.id === 'duck' ? 0.15 : 0.25) + Math.hypot(toy.vx, toy.vz) * dt * 0.5;
        toy.mesh.rotation.z = Math.sin(simTime * 1.8 + toy.phase) * 0.07;
      }
    }

    // Update expanding ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.life -= dt * 0.9;
      if (r.life <= 0) {
        scene.remove(r.mesh);
        r.mat.dispose();
        ripples.splice(i, 1);
      } else {
        const s = THREE.MathUtils.lerp(r.maxScale, 0.45, r.life);
        r.mesh.scale.setScalar(s);
        r.mat.opacity = r.life * 0.68;
      }
    }

    // Update splash droplets
    for (let i = droplets.length - 1; i >= 0; i--) {
      const dr = droplets[i];
      dr.life -= dt * 1.3;
      dr.vy -= 8.8 * dt;
      dr.mesh.position.x += dr.vx * dt;
      dr.mesh.position.y += dr.vy * dt;
      dr.mesh.position.z += dr.vz * dt;
      if (dr.life <= 0 || dr.mesh.position.y < WATER_Y - 0.1) {
        scene.remove(dr.mesh);
        droplets.splice(i, 1);
      }
    }

    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }
  tick();

  return {
    splash: () => triggerSplash(),
    scatterToys,
    setFloatieVisible(v) {
      floatieGroup.visible = Boolean(v);
    },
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
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      poolTileTex.dispose();
      deckTileTex.dispose();
      disposeUmbrellaTex();
      beachBuilt.dispose();
      controls.dispose();
      renderer.dispose();
      hostEl.innerHTML = '';
    },
  };
}
