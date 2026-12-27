/**
 * Storybook golden-hour 3D test scene:
 * One sunlit village neighbourhood (Data Structures), one four-legged ginger tabby cat (Mochi),
 * and one of each unit shape (cushion, box, terracotta cat-ear cottage).
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createCumulusCloud,
  createFlowerBush,
  createFourLeggedCat,
  createGiantYarnBall,
  createGoldenSkyDome,
  createPicketFence,
  createStorybookBox,
  createStorybookCatCottage,
  createStorybookCushion,
  createStorybookTree,
  createStorybookValley,
  createStreetLamp,
} from './builders.js';
import { createGlowTexture } from './textures.js';

const rootEl = document.getElementById('scene-root');
const detailCard = document.getElementById('detail-card');
const detailTitle = document.getElementById('detail-title');
const detailBadge = document.getElementById('detail-badge');
const detailBody = document.getElementById('detail-body');
const detailCloseBtn = document.getElementById('detail-close-btn');
const detailLogBtn = document.getElementById('detail-log-btn');
const resetCamBtn = document.getElementById('reset-cam-btn');
const motionToggleBtn = document.getElementById('motion-toggle-btn');
const toastEl = document.getElementById('toast');
const focusButtons = document.querySelectorAll('[data-focus]');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2400);
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch {
  rootEl.innerHTML = `
    <div class="fallback">
      <div class="fallback-card">
        <h2 class="hud-title">3D View Unavailable</h2>
        <p class="hud-sub" style="margin:10px 0 16px">Your browser couldn't start WebGL. You can still use the full 2D list and city view!</p>
        <a class="btn btn-primary" href="./index.html">Back to 2D app</a>
      </div>
    </div>
  `;
  throw new Error('WebGL unavailable');
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
rootEl.appendChild(renderer.domElement);

// Scene with warm golden-hour distance haze
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xe9d7c3, 0.0155);

// Golden-hour sky dome
scene.add(createGoldenSkyDome());

// Camera (pulled slightly back so full fish weathervane, cat ears, and sunlit clouds shine!)
const DEFAULT_CAM_POS = new THREE.Vector3(6.2, 3.65, 12.6);
const DEFAULT_TARGET = new THREE.Vector3(0.1, 2.25, -0.4);
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 160);
camera.position.copy(DEFAULT_CAM_POS);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(DEFAULT_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 4.2;
controls.maxDistance = 24;
controls.maxPolarAngle = Math.PI * 0.475;
controls.update();

// Golden-hour sunlit lighting
const hemiLight = new THREE.HemisphereLight(0xbcd7f7, 0x9b8255, 1.15);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffdca8, 2.25);
sunLight.position.set(-10, 8.5, 6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 36;
sunLight.shadow.camera.left = -11;
sunLight.shadow.camera.right = 11;
sunLight.shadow.camera.top = 11;
sunLight.shadow.camera.bottom = -11;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// Soft cool sky bounce fill from opposite side so shadows feel warm & airy
const bounceLight = new THREE.DirectionalLight(0xb9cef0, 0.55);
bounceLight.position.set(8, 5, -6);
scene.add(bounceLight);

// Rolling meadow valley + cobblestone courtyard + paw-print stepping stones
scene.add(createStorybookValley());

// Hero storybook cat-ear cottage (Done unit)
const cottage = createStorybookCatCottage();
cottage.group.position.set(0.75, 0, -0.95);
cottage.group.rotation.y = -0.22;
scene.add(cottage.group);

// Unit 2: Study Box with pink yarn ball (In progress)
const studyBox = createStorybookBox();
studyBox.group.position.set(-2.35, 0, 0.75);
studyBox.group.rotation.y = 0.36;
scene.add(studyBox.group);

// Unit 3: Plush pastel cushion (Not started)
const cushion = createStorybookCushion();
cushion.group.position.set(2.95, 0, 1.45);
scene.add(cushion.group);

// Resident four-legged ginger tabby cat (Mochi)
const mochi = createFourLeggedCat({ name: 'Mochi' });
mochi.group.position.set(0.05, 0, 2.15);
mochi.group.rotation.y = 0.35;
scene.add(mochi.group);

// Cozy storybook village props
const lamp = createStreetLamp({ withLight: true });
lamp.position.set(-1.65, 0, 2.35);
lamp.rotation.y = -0.25;
scene.add(lamp);

const blueYarn = createGiantYarnBall({ color: 'blue', scale: 0.92 });
blueYarn.position.set(3.55, 0, -0.35);
scene.add(blueYarn);

// Wooden picket fences framing the cottage garden
const fenceLeft = createPicketFence(3.6, 6);
fenceLeft.position.set(-3.8, 0, -0.6);
fenceLeft.rotation.y = 0.52;
scene.add(fenceLeft);

const fenceRight = createPicketFence(3.2, 5);
fenceRight.position.set(4.1, 0, 0.85);
fenceRight.rotation.y = -0.62;
scene.add(fenceRight);

// Lush olive-meadow trees framing the neighbourhood
const treeSpecs = [
  [-4.2, -2.8, 1.18, 0],
  [4.35, -3.2, 1.08, 1],
  [-1.95, -5.8, 1.32, 2],
  [2.5, -7.2, 1.25, 0],
  [-8.6, -6.5, 1.45, 1],
  [8.4, -7.8, 1.5, 2],
];
for (const [tx, tz, sc, hv] of treeSpecs) {
  const tr = createStorybookTree({ scale: sc, hueVariant: hv });
  tr.position.set(tx, 0, tz);
  scene.add(tr);
}

// Flower bushes along fences and corners
const bushSpecs = [
  [-3.25, 1.95, 0.92, 0xf2a7be],
  [2.45, 2.65, 0.85, 0xfff0a3],
  [3.45, -1.6, 1.05, 0xd8baf5],
  [-2.85, -1.8, 0.95, 0xf6c0a2],
  [0.2, -4.1, 1.1, 0xf2a7be],
];
for (const [bx, bz, sc, col] of bushSpecs) {
  const bush = createFlowerBush({ scale: sc, blossomColor: col });
  bush.position.set(bx, 0, bz);
  scene.add(bush);
}

// Big sunlit cumulus clouds across the golden-hour sky
const clouds = [
  { mesh: createCumulusCloud({ scale: 2.2 }), base: [-16, 9.8, -32], speed: 0.14, amp: 1.8 },
  { mesh: createCumulusCloud({ scale: 2.6 }), base: [7.5, 10.8, -38], speed: 0.11, amp: 2.1 },
  { mesh: createCumulusCloud({ scale: 1.9 }), base: [22, 8.8, -28], speed: 0.15, amp: 1.6 },
  { mesh: createCumulusCloud({ scale: 1.7 }), base: [-26, 8.2, -26], speed: 0.13, amp: 1.5 },
  { mesh: createCumulusCloud({ scale: 2.0 }), base: [-2.5, 11.4, -46], speed: 0.09, amp: 2.2 },
];
for (const c of clouds) {
  c.mesh.position.set(...c.base);
  scene.add(c.mesh);
}

// Gentle golden-hour drifting dust / pollen motes
const moteCount = 36;
const moteGeo = new THREE.BufferGeometry();
const motePositions = new Float32Array(moteCount * 3);
const motePhases = [];
for (let i = 0; i < moteCount; i++) {
  motePositions[i * 3] = (Math.random() - 0.5) * 14;
  motePositions[i * 3 + 1] = 0.6 + Math.random() * 4.5;
  motePositions[i * 3 + 2] = (Math.random() - 0.5) * 10;
  motePhases.push(Math.random() * Math.PI * 2);
}
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
const moteMat = new THREE.PointsMaterial({
  map: createGlowTexture('rgba(255, 240, 185, 0.95)', 'rgba(255, 215, 130, 0)'),
  size: 0.24,
  transparent: true,
  opacity: 0.72,
  depthWrite: false,
});
const motes = new THREE.Points(moteGeo, moteMat);
scene.add(motes);

// Interactive targets
const targets = {
  cat: mochi.group,
  cushion: cushion.group,
  box: studyBox.group,
  house: cottage.group,
};
const pickables = Object.values(targets);
let selectedInfo = null;

function selectItem(key, info) {
  selectedInfo = info;
  detailTitle.textContent = info.title;
  detailBadge.textContent = info.badge;
  detailBadge.dataset.kind = info.kind;
  detailBody.textContent = info.description;
  detailCard.hidden = false;

  focusButtons.forEach((btn) =>
    btn.classList.toggle('is-active', btn.dataset.focus === key)
  );
}

function clearSelection() {
  selectedInfo = null;
  detailCard.hidden = true;
  focusButtons.forEach((btn) => btn.classList.remove('is-active'));
}

detailCloseBtn.addEventListener('click', clearSelection);
detailLogBtn.addEventListener('click', () => {
  if (!selectedInfo) return;
  showToast(`Demo only — in the full 3D city this logs study for "${selectedInfo.title}"!`);
});

focusButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.focus;
    const obj = targets[key];
    if (!obj) return;
    selectItem(key, obj.userData.interactiveInfo);
    const wp = new THREE.Vector3();
    obj.getWorldPosition(wp);
    controls.target.set(wp.x, Math.max(0.75, wp.y + 0.8), wp.z);
  });
});

resetCamBtn.addEventListener('click', () => {
  camera.position.copy(DEFAULT_CAM_POS);
  controls.target.copy(DEFAULT_TARGET);
  controls.update();
  showToast('Camera reset.');
});

// Raycast click vs drag
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  downPos = null;
  if (dist > 6) return;

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pickables, true);
  if (hits.length > 0) {
    const hitRoot = hits[0].object.userData.interactiveRoot;
    const key = Object.keys(targets).find((k) => targets[k] === hitRoot);
    if (key && hitRoot?.userData.interactiveInfo) {
      selectItem(key, hitRoot.userData.interactiveInfo);
    }
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pickables, true);
  renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
});

// Reduced motion support
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = motionQuery.matches;
function syncMotionButton() {
  motionToggleBtn.textContent = reducedMotion ? 'Motion: Off' : 'Motion: On';
  motionToggleBtn.setAttribute('aria-pressed', String(reducedMotion));
}
syncMotionButton();

motionQuery.addEventListener('change', (e) => {
  reducedMotion = e.matches;
  syncMotionButton();
});
motionToggleBtn.addEventListener('click', () => {
  reducedMotion = !reducedMotion;
  syncMotionButton();
  showToast(reducedMotion ? 'Gentle motion paused.' : 'Gentle motion enabled.');
});

// Keyboard support
const keysHeld = new Set();
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    clearSelection();
    return;
  }
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  keysHeld.add(e.key.toLowerCase());
});
window.addEventListener('keyup', (e) => keysHeld.delete(e.key.toLowerCase()));

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation loop
const clock = new THREE.Clock();
let simTime = 0;

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);

  const panSpeed = 4.6 * dt;
  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);
  forward.y = 0;
  forward.normalize();
  const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

  const move = new THREE.Vector3();
  if (keysHeld.has('w') || keysHeld.has('arrowup')) move.add(forward);
  if (keysHeld.has('s') || keysHeld.has('arrowdown')) move.sub(forward);
  if (keysHeld.has('d') || keysHeld.has('arrowright')) move.add(right);
  if (keysHeld.has('a') || keysHeld.has('arrowleft')) move.sub(right);
  if (move.lengthSq() > 0) {
    move.normalize().multiplyScalar(panSpeed);
    camera.position.add(move);
    controls.target.add(move);
  }

  if (!reducedMotion) {
    simTime += dt;
    mochi.animate(simTime);

    // Subtle weathervane sway in evening breeze
    cottage.vane.rotation.y = Math.sin(simTime * 0.6) * 0.25;

    // Gentle rising chimney smoke puffs
    const p1 = (simTime * 0.35) % 1;
    const p2 = (simTime * 0.35 + 0.5) % 1;
    cottage.puff1.position.y = 4.85 + p1 * 1.15;
    cottage.puff1.scale.setScalar(0.7 + p1 * 0.7);
    cottage.puff1.material.opacity = (1 - p1) * 0.78;
    cottage.puff2.position.y = 4.85 + p2 * 1.15;
    cottage.puff2.scale.setScalar(0.7 + p2 * 0.7);
    cottage.puff2.material.opacity = (1 - p2) * 0.78;

    // Drifting sunlit cumulus clouds
    clouds.forEach((c, i) => {
      c.mesh.position.x = c.base[0] + Math.sin(simTime * c.speed + i * 1.3) * c.amp;
      c.mesh.position.y = c.base[1] + Math.cos(simTime * c.speed * 0.7 + i) * 0.3;
    });

    // Floating sunlit dust motes
    const attr = motes.geometry.attributes.position;
    for (let i = 0; i < moteCount; i++) {
      attr.setY(i, attr.getY(i) + Math.sin(simTime * 0.7 + motePhases[i]) * 0.0028);
    }
    attr.needsUpdate = true;
  }

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

tick();
