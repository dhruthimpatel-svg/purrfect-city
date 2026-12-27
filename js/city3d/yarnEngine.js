/**
 * Interactive 3D Yarn Store!
 * Calming activity: pick cozy pastel yarn colours and gently knit striped rows
 * onto a soft draped scarf (saved automatically in localStorage under `purrfectCity:scarf`).
 * Zero scores, zero timers — knit & unwind at your own pace!
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createPlayerPinkCat } from './playerCat.js';
import { createPlasterTexture, createWoodTexture } from './textures.js';

function createPureYarnTexture(baseHexStr) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHexStr;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle tonal shading strands matching the true swatch colour (never pink-tinted!)
  ctx.lineWidth = 4;
  for (let i = 0; i < 42; i++) {
    const x0 = (i * 29) % 256;
    const y0 = (i * 43) % 256;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(60,40,32,0.16)';
    ctx.beginPath();
    ctx.moveTo(x0 - 40, y0);
    ctx.bezierCurveTo(x0 + 20, y0 + 28, x0 + 60, y0 - 24, x0 + 120, y0 + 10);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const YARN_COLOURS = [
  { id: 'blush', label: 'Blush', hex: 0xf4a8c0, str: '#f4a8c0' },
  { id: 'butter', label: 'Butter', hex: 0xffe49c, str: '#ffe49c' },
  { id: 'mint', label: 'Mint', hex: 0xaad6bc, str: '#aad6bc' },
  { id: 'sky', label: 'Sky', hex: 0xa8cde8, str: '#a8cde8' },
  { id: 'lavender', label: 'Lavender', hex: 0xcab8ec, str: '#cab8ec' },
  { id: 'peach', label: 'Peach', hex: 0xf5bfa0, str: '#f5bfa0' },
  { id: 'cream', label: 'Cream', hex: 0xfff3de, str: '#fff3de' },
  { id: 'cocoa', label: 'Cocoa', hex: 0x997057, str: '#997057' },
];

function findYarn(id) {
  return YARN_COLOURS.find((c) => c.id === id) || YARN_COLOURS[0];
}

export function createYarnEngine({
  hostEl,
  initialRows = [],
  lowDetail = false,
  reducedMotion = false,
  onPickYarn,
}) {
  let isDisposed = false;
  let isReducedMotion = reducedMotion;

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
  scene.background = new THREE.Color(0xf4eef7);
  scene.fog = new THREE.FogExp2(0xf4eef7, 0.022);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
  camera.position.set(0.3, 3.0, 5.4);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0.2, 1.45, -0.35);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.6;
  controls.maxDistance = 8.8;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.update();

  scene.add(new THREE.HemisphereLight(0xf6eeff, 0x99795c, 1.4));
  const sun = new THREE.DirectionalLight(0xffe5b8, 1.65);
  sun.position.set(-4, 6, 4);
  sun.castShadow = !lowDetail;
  scene.add(sun);

  // Enclosed warm lavender-cream yarn shop walls
  const floorTex = createWoodTexture('#b88b5e', '#7e5936', 8);
  floorTex.repeat.set(3, 3);
  const wallMat = new THREE.MeshStandardMaterial({
    map: createPlasterTexture(),
    color: 0xf4ecf7,
    roughness: 0.92,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#966a44', '#634329', 2),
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

  // Soft lavender wainscot
  const wainscot = new THREE.Mesh(
    new THREE.BoxGeometry(13.8, 1.25, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xded3eb, roughness: 0.88 })
  );
  wainscot.position.set(0, 0.62, -3.3);
  scene.add(wainscot);

  // Back yarn display cubby shelf + brackets holding clickable true-colour yarn balls!
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 0.78), woodMat);
  shelf.position.set(-0.2, 2.45, -2.9);
  scene.add(shelf);
  for (const bx of [-2.4, -0.2, 2.0]) {
    const vBrk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.3, 0.11), woodMat);
    vBrk.position.set(bx, 2.26, -3.26);
    scene.add(vBrk);
    const dBrk = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.56), woodMat);
    dBrk.position.set(bx, 2.38, -2.98);
    scene.add(dBrk);
  }

  const yarnBalls = [];
  const yarnTexCache = new Map();
  YARN_COLOURS.forEach((yc, i) => {
    const tex = createPureYarnTexture(yc.str);
    yarnTexCache.set(yc.id, tex);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 14),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })
    );
    ball.position.set(-2.5 + i * 0.66, 2.78, -2.86);
    ball.castShadow = true;
    ball.userData = { yarnId: yc.id };
    scene.add(ball);
    yarnBalls.push({ mesh: ball, baseY: 2.78, bounce: 0, id: yc.id });
  });

  // Cozy oak worktable & bamboo knitting needles holding your draped scarf!
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.8), woodMat);
  tableTop.position.set(0, 0.92, -0.1);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  scene.add(tableTop);
  for (const [lx, lz] of [[-1.35, -0.7], [1.35, -0.7], [-1.35, 0.5], [1.35, 0.5]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.14), woodMat);
    leg.position.set(lx, 0.46, lz);
    scene.add(leg);
  }

  // Pair of crossed bamboo knitting needles with attached pink stopper knobs!
  const needleMat = new THREE.MeshStandardMaterial({ color: 0xe6be8a, roughness: 0.5 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xf4a8c0, roughness: 0.4 });
  for (const side of [-1, 1]) {
    const nGroup = new THREE.Group();
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 2.3, 10), needleMat);
    needle.castShadow = true;
    nGroup.add(needle);
    // Stopper knob attached directly at the top outer end along the local Y axis!
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), tipMat);
    knob.position.set(0, -1.16, 0);
    nGroup.add(knob);

    nGroup.position.set(side * 0.48, 1.66, -0.02);
    nGroup.rotation.z = side * 1.16;
    nGroup.rotation.y = side * 0.12;
    scene.add(nGroup);
  }

  // Dynamic group for knitted striped scarf rows!
  const scarfGroup = new THREE.Group();
  scene.add(scarfGroup);
  let lastRowBounce = 0;

  function rebuildScarf(rows = []) {
    while (scarfGroup.children.length > 0) scarfGroup.remove(scarfGroup.children[0]);
    const list = rows.slice(-14);
    list.forEach((colId, idx) => {
      const yc = findYarn(colId);
      const tex = yarnTexCache.get(yc.id);
      const row = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.128, 0.25),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 })
      );
      const depth = idx * 0.105;
      const y = 1.48 - Math.min(depth, 0.48) * 0.88;
      const z = -0.02 + Math.max(0, depth - 0.48) * 0.92;
      row.position.set(0, y, z);
      row.rotation.x = idx < 5 ? -0.34 : 0.04;
      row.castShadow = true;
      row.receiveShadow = true;
      row.userData.rowIdx = idx;
      scarfGroup.add(row);
    });
    // Cute soft fringe tassels at the bottom end when >= 1 row knitted
    if (list.length > 0) {
      const tailColour = findYarn(list[list.length - 1]).hex;
      const fringeMat = new THREE.MeshStandardMaterial({ color: tailColour, roughness: 0.92 });
      const last = scarfGroup.children[scarfGroup.children.length - 1];
      for (let i = -2; i <= 2; i++) {
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.24, 6), fringeMat);
        f.rotation.x = Math.PI / 2;
        f.position.set(i * 0.24, last.position.y - 0.01, last.position.z + 0.22);
        scarfGroup.add(f);
      }
    }
    if (!isReducedMotion && list.length > 0) lastRowBounce = 1.0;
  }
  rebuildScarf(initialRows);

  // Cute visiting spec-free pink cat watching the yarn balls!
  const myCat = createPlayerPinkCat();
  myCat.setHaloVisible(false);
  myCat.group.position.set(-2.15, 0.02, 0.45);
  myCat.group.rotation.y = 0.72;
  myCat.group.scale.setScalar(1.1);
  scene.add(myCat.group);

  // Click any back-shelf yarn ball to bounce it & pick that colour!
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const onPointerUp = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(yarnBalls.map((y) => y.mesh), false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.yarnId;
      const yb = yarnBalls.find((y) => y.id === id);
      if (yb) yb.bounce = 1.0;
      if (typeof onPickYarn === 'function') onPickYarn(id);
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

    for (const yb of yarnBalls) {
      if (yb.bounce > 0) yb.bounce = Math.max(0, yb.bounce - dt * 2.2);
      yb.mesh.position.y = yb.baseY + Math.sin(yb.bounce * Math.PI) * 0.22;
      if (!isReducedMotion) yb.mesh.rotation.y += dt * 0.18;
    }
    if (lastRowBounce > 0) {
      lastRowBounce = Math.max(0, lastRowBounce - dt * 3);
      scarfGroup.position.y = Math.sin(lastRowBounce * Math.PI) * 0.06;
    } else {
      scarfGroup.position.y = 0;
    }

    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }
  tick();

  return {
    setRows: rebuildScarf,
    setReducedMotion(val) {
      isReducedMotion = Boolean(val);
    },
    dispose() {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      yarnTexCache.forEach((t) => t.dispose());
      controls.dispose();
      renderer.dispose();
      hostEl.innerHTML = '';
    },
  };
}
