/**
 * Reusable Three.js storybook city engine (Full 3D Village):
 * - Town Square, realistic scaled Fish Fountain, winding stream, 2 arched bridges, paw paths
 * - 4 charming village shops (Cat Café, Fish Bakery, Yarn Store, Bookshop) with signs & awnings
 * - ONE grand cat-ear house per subject (with hinged swinging oak door + unique resident cat!)
 * - Gentle walking cats strolling around paths (ignored by raycasting, skipped in Low-Detail!)
 * - Smooth camera glides, Low-Detail mode, reduced-motion support, clean dispose()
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
  createStorybookCatCottage,
  createStorybookTree,
  createStreetLamp,
} from './builders.js';
import { buildSubjectVisualMap } from './catRoster.js';
import {
  getBridgeSpecs,
  getNeighbourhoodPad,
  getStreamDistanceSq,
} from './cityLayout.js';
import { createPlayerPinkCat } from './playerCat.js';
import { createRoamWorld, playSoftMeow } from './roamWorld.js';
import { createGlowTexture } from './textures.js';
import { showSaveStatus } from '../ui.js';
import {
  createFishFountain,
  createNeighbourhoodPad,
  createParkBench,
  createPostOffice,
  createStoneBridge,
  createStorybookShop,
  createStream,
  createTownSquarePlaza,
  createTownValley,
  createWindingPaths,
} from './townBuilders.js';

const PREFS_KEY = 'purrfectCity:prefs';

export function loadCity3DPrefs() {
  const defaults = {
    lowDetail: false,
    rainOn: false,
    rainMuted: false,
    catMode: 'visit',
    reducedMotion: null,
    poolFloatie: true,
  };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      lowDetail: Boolean(parsed?.lowDetail),
      rainOn: Boolean(parsed?.rainOn),
      rainMuted: Boolean(parsed?.rainMuted),
      catMode: parsed?.catMode === 'roam' ? 'roam' : 'visit',
      reducedMotion:
        typeof parsed?.reducedMotion === 'boolean' ? parsed.reducedMotion : null,
      poolFloatie:
        typeof parsed?.poolFloatie === 'boolean' ? parsed.poolFloatie : true,
    };
  } catch {
    return defaults;
  }
}

export function saveCity3DPrefs(patch) {
  try {
    const merged = { ...loadCity3DPrefs(), ...(patch || {}) };
    localStorage.setItem(PREFS_KEY, JSON.stringify(merged));
    showSaveStatus(true);
    return true;
  } catch (err) {
    console.error('Purrfect City failed to save preferences:', err);
    showSaveStatus(false, '⚠ Could not save settings! Browser storage may be full or blocked.');
    return false;
  }
}

const DEFAULT_CAM_POS = new THREE.Vector3(2.2, 6.8, 25.0);
const DEFAULT_TARGET = new THREE.Vector3(0.4, 2.0, -0.4);

function getOverviewCamPos(aspect) {
  if (aspect >= 1.35) return DEFAULT_CAM_POS.clone();
  // Pull back smoothly on tablets & portrait phones so ALL 5 houses & Post Office fit comfortably!
  const zoomFactor = Math.min(2.85, Math.max(1.0, 1.82 / Math.max(0.38, aspect)));
  return new THREE.Vector3(
    0.4,
    DEFAULT_TARGET.y + (DEFAULT_CAM_POS.y - DEFAULT_TARGET.y) * (0.9 + zoomFactor * 0.48),
    DEFAULT_TARGET.z + (DEFAULT_CAM_POS.z - DEFAULT_TARGET.z) * zoomFactor
  );
}

export function createCityEngine({
  hostEl,
  subjects = [],
  units = [],
  pendingTaskCount = 0,
  lowDetail = false,
  rainOn = false,
  rainMuted = false,
  catMode = 'visit',
  reducedMotion = false,
  initialCamera = null,
  onSelect,
  onEnterHouse,
  onEnterShop,
  onOpenPostOffice,
  onNearbyHouse,
  onToggleRain,
  onCatGreet,
  onPoseChange,
}) {
  let isDisposed = false;
  let isLowDetail = lowDetail;
  let isRainOn = rainOn;
  let isMuted = rainMuted;
  let currentCatMode = catMode === 'roam' ? 'roam' : 'visit';
  let isReducedMotion = reducedMotion;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !isLowDetail, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  renderer.setPixelRatio(isLowDetail ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(hostEl.clientWidth || window.innerWidth, hostEl.clientHeight || 600);
  renderer.shadowMap.enabled = !isLowDetail;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  hostEl.innerHTML = '';
  hostEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xe9d7c3, 0.0108);

  const width = hostEl.clientWidth || window.innerWidth;
  const height = hostEl.clientHeight || 600;
  const initAspect = width / Math.max(1, height);
  const camera = new THREE.PerspectiveCamera(44, initAspect, 0.1, 260);
  camera.position.copy(initialCamera?.cam || getOverviewCamPos(initAspect));

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(initialCamera?.target || DEFAULT_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 4.0;
  controls.maxDistance = 82;
  controls.maxPolarAngle = Math.PI * 0.468;
  controls.update();

  // Golden-hour sky dome & warm sunlit lighting
  const skyDome = createGoldenSkyDome();
  scene.add(skyDome);
  const hemiLight = new THREE.HemisphereLight(0xbcd7f7, 0x998255, 1.18);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffdca8, 2.25);
  sunLight.position.set(-16, 14, 10);
  sunLight.castShadow = !isLowDetail;
  sunLight.shadow.mapSize.set(isLowDetail ? 512 : 2048, isLowDetail ? 512 : 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 68;
  sunLight.shadow.camera.left = -26;
  sunLight.shadow.camera.right = 26;
  sunLight.shadow.camera.top = 26;
  sunLight.shadow.camera.bottom = -26;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const bounceLight = new THREE.DirectionalLight(0xb9cef0, 0.5);
  bounceLight.position.set(14, 8, -10);
  scene.add(bounceLight);

  // Valley, Town Square plaza, realistic scaled Fish Fountain, stream, 2 bridges, paw paths
  const valleyMesh = createTownValley({ lowDetail: isLowDetail });
  scene.add(valleyMesh);
  const plazaMesh = createTownSquarePlaza();
  scene.add(plazaMesh);

  const fountain = createFishFountain();
  scene.add(fountain.group);

  scene.add(createStream({ lowDetail: isLowDetail }).group);

  const bridgeSpecs = getBridgeSpecs();
  for (const b of bridgeSpecs) {
    const bridge = createStoneBridge();
    bridge.position.set(b.pos.x, 0.04, b.pos.z);
    bridge.rotation.y = b.rotY;
    scene.add(bridge);
  }

  scene.add(createWindingPaths({ lowDetail: isLowDetail }));

  // Plaza benches & vintage street lamps
  const benchLeft = createParkBench();
  benchLeft.position.set(-3.35, 0.06, -2.55);
  benchLeft.rotation.y = 0.75;
  scene.add(benchLeft);

  const benchRight = createParkBench();
  benchRight.position.set(3.35, 0.06, -2.55);
  benchRight.rotation.y = -0.75;
  scene.add(benchRight);

  const lampSpots = [
    [-3.85, 2.55, 0.5],
    [3.85, 2.55, -0.5],
    [-4.35, -3.55, 2.2],
    [4.35, -3.55, -2.2],
  ];
  lampSpots.forEach(([lx, lz, rot], idx) => {
    const lamp = createStreetLamp({ withLight: !isLowDetail && idx < 2 });
    lamp.position.set(lx, 0.05, lz);
    lamp.rotation.y = rot;
    scene.add(lamp);
  });

  // --- 4 Charming Village Shops with signs & striped awnings ---
  const pickables = [fountain.group];
  const shopDefs = [
    { name: 'Cat Café', roofHex: 0xc27a7a, awningHex: '#d97c84', x: -6.2, z: 3.1, rotY: 0.58, accentProp: 'cafe' },
    { name: 'Fish Bakery', roofHex: 0xc77e52, awningHex: '#d98f5c', x: 6.3, z: 2.9, rotY: -0.58, accentProp: 'bakery' },
    { name: 'Yarn Store', roofHex: 0x8f7eb5, awningHex: '#9d87cc', x: -4.9, z: -6.5, rotY: 0.42, accentProp: 'yarn' },
    { name: 'Bookshop', roofHex: 0x6c9678, awningHex: '#73a37e', x: 5.0, z: -6.4, rotY: -0.42, accentProp: 'books' },
  ];
  const focusTargets = {
    square: {
      cam: DEFAULT_CAM_POS.clone(),
      target: DEFAULT_TARGET.clone(),
      info: fountain.group.userData.interactiveInfo,
    },
    fountain: {
      cam: new THREE.Vector3(3.2, 3.1, 5.8),
      target: new THREE.Vector3(0, 1.55, 0),
      info: fountain.group.userData.interactiveInfo,
    },
  };

  const shopDoors = new Map();
  const solidBuildings = [];
  let activeDoorAnim = null;

  for (const s of shopDefs) {
    const built = createStorybookShop(s);
    const shop = built.group;
    shop.position.set(s.x, 0, s.z);
    shop.rotation.y = s.rotY;
    shop.scale.setScalar(0.86);
    scene.add(shop);
    pickables.push(shop);
    solidBuildings.push({ x: s.x, z: s.z, r: 1.62, roofY: 2.38, lowRoof: true });

    shop.updateMatrixWorld(true);
    const doorWorldPos = built.doorWorldOffset.clone();
    shop.localToWorld(doorWorldPos);
    const frontN = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), s.rotY);
    shopDoors.set(built.shopId, {
      id: built.shopId,
      shopKey: s.accentProp,
      title: s.name,
      doorPivot: built.doorPivot,
      doorWorldPos,
      doorCamClose: doorWorldPos.clone().addScaledVector(frontN, 3.6).add(new THREE.Vector3(0, 0.45, 0)),
      doorCamInside: doorWorldPos.clone().addScaledVector(frontN, 0.35).add(new THREE.Vector3(0, 0.16, 0)),
    });

    const info = shop.userData.interactiveInfo;
    focusTargets[info.id] = {
      cam: new THREE.Vector3(s.x + Math.sin(s.rotY) * 5.2, 3.2, s.z + Math.cos(s.rotY) * 5.2),
      target: new THREE.Vector3(s.x, 1.0, s.z),
      info,
    };
  }

  // --- ONE Grand Cat-Ear House per Subject + Unique Resident Cat ---
  const animatedCats = [];
  const animatedChimneys = [];
  const houseDoors = new Map();

  const visualMap = buildSubjectVisualMap(subjects);
  const padCount = Math.max(subjects.length, 5);

  for (let i = 0; i < padCount; i++) {
    const basePad = getNeighbourhoodPad(i);
    const subject = subjects[i] || null;
    const label = subject ? subject.name : basePad.label;

    const padGroup = createNeighbourhoodPad({ ...basePad, label }, i);
    scene.add(padGroup);

    const outDir = new THREE.Vector2(basePad.x, basePad.z).normalize();
    const camPos = new THREE.Vector3(
      basePad.x + (basePad.z > 0 ? outDir.x * 7.8 : -outDir.x * 7.0),
      4.1,
      basePad.z + (basePad.z > 0 ? outDir.y * 7.8 : 8.6)
    );
    const targetPos = new THREE.Vector3(basePad.x, 1.25, basePad.z);

    if (!subject) {
      padGroup.userData.interactiveInfo = {
        id: basePad.id,
        kind: 'pad',
        title: basePad.label,
        badge: 'Open lot',
        description: 'Ready for a new subject! Click "+ Add house" to build a cottage and welcome a new cat.',
      };
      padGroup.traverse((o) => {
        o.userData.interactiveInfo = padGroup.userData.interactiveInfo;
      });
      pickables.push(padGroup);
      focusTargets[basePad.id] = {
        cam: camPos,
        target: targetPos,
        info: padGroup.userData.interactiveInfo,
      };
      continue;
    }

    const { cat: catProfile, roof: roofStyle } = visualMap.get(subject.id);
    const subUnits = units.filter((u) => u.subjectId === subject.id);
    const doneCount = subUnits.filter((u) => u.status === 'done').length;
    const subFocusId = `sub:${subject.id}`;

    const houseSummary = {
      id: subFocusId,
      focusId: subFocusId,
      kind: 'subject-house',
      subjectId: subject.id,
      title: subject.name,
      badge: `${doneCount}/${subUnits.length} sparkling · Cat: ${catProfile.name}`,
      description: `${catProfile.name} the ${catProfile.breed} lives here. Click the house (or "Open door") to step inside and view all chapters!`,
    };

    padGroup.userData.interactiveInfo = houseSummary;
    padGroup.traverse((o) => {
      o.userData.interactiveInfo = houseSummary;
    });
    pickables.push(padGroup);
    focusTargets[subFocusId] = { cam: camPos, target: targetPos, info: houseSummary };

    // Grand cat-ear house centered cleanly on the pad with HINGED SWINGING DOOR!
    const house = createStorybookCatCottage({
      info: houseSummary,
      roofStyle,
      lowDetail: isLowDetail,
    });
    house.group.scale.setScalar(0.84);
    house.group.position.set(0.0, 0.06, -0.35);
    padGroup.add(house.group);
    pickables.push(house.group);
    animatedChimneys.push({ puff1: house.puff1, puff2: house.puff2, baseY: 4.78, phase: i * 0.27 });
    const hCenterWorld = new THREE.Vector3(0, 0, -0.35).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      basePad.rotY
    );
    solidBuildings.push({
      x: basePad.x + hCenterWorld.x,
      z: basePad.z + hCenterWorld.z,
      r: 2.05,
      roofY: 3.4,
      lowRoof: false,
    });

    // Record doorway coordinates in world space for smooth door-swing glide
    padGroup.updateMatrixWorld(true);
    const doorWorldPos = house.doorWorldOffset.clone();
    house.group.localToWorld(doorWorldPos);
    const frontNormal = new THREE.Vector3(0, 0, 1).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      basePad.rotY
    );
    houseDoors.set(subject.id, {
      doorPivot: house.doorPivot,
      doorWorldPos,
      doorCamClose: doorWorldPos.clone().addScaledVector(frontNormal, 4.1).add(new THREE.Vector3(0, 0.52, 0)),
      doorCamInside: doorWorldPos.clone().addScaledVector(frontNormal, 0.35).add(new THREE.Vector3(0, 0.2, 0)),
    });

    // Unique resident cat perched clearly on front-left beside the house steps
    const residentCat = createFourLeggedCat({
      name: catProfile.name,
      profile: catProfile,
      info: {
        id: `cat:${subject.id}`,
        focusId: subFocusId,
        kind: 'cat',
        subjectId: subject.id,
        title: `${catProfile.name} (${subject.name})`,
        badge: `${catProfile.breed} · Resident Cat`,
        description: `${catProfile.name} guards the ${subject.name} house (${doneCount}/${subUnits.length} sparkling). Cats never get sad or leave if you take a break!`,
      },
    });
    residentCat.group.position.set(-1.75, 0.06, 1.98);
    residentCat.group.rotation.y = 0.45;
    residentCat.group.scale.setScalar(1.18);
    padGroup.add(residentCat.group);
    pickables.push(residentCat.group);
    const resCatWorld = new THREE.Vector3(-1.75, 0, 1.98).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      basePad.rotY
    );
    animatedCats.push({
      cat: residentCat,
      phase: i * 1.37,
      name: catProfile.name,
      worldPos: new THREE.Vector3(basePad.x + resCatWorld.x, 0, basePad.z + resCatWorld.z),
      greetCooldown: 0,
    });
  }

  // --- PLAYABLE PINK CAT WITH SPECS (Arrow keys / WASD / Tap to walk!) ---
  const playerCat = createPlayerPinkCat();
  const playerStart = new THREE.Vector3(-1.35, 0.09, 4.35);
  playerCat.group.position.copy(playerStart);
  playerCat.group.rotation.y = 0.25;
  scene.add(playerCat.group);

  // Cute pulsing pink tap-to-walk ground marker
  const walkMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.44, 24),
    new THREE.MeshBasicMaterial({
      color: 0xf48fb1,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  walkMarker.rotation.x = -Math.PI / 2;
  walkMarker.position.y = 0.11;
  walkMarker.visible = false;
  scene.add(walkMarker);

  let walkTarget = null;
  let pendingEnterAfterWalk = null;
  let lastNearbySubjectId = null;
  let playerMoving = false;
  let isRunning = false;
  let actionPose = null; // null | 'sit' | 'stretch' | 'nap'
  let jumpVel = 0;
  let playerYOffset = 0;
  let isGrounded = true;
  let virtualMoveX = 0;
  let virtualMoveZ = 0;
  let idleTimer = 0;
  let autoWanderTimer = 0;
  let pawTimer = 0;
  let splashTimer = 0;
  let isOrbitDragging = false;
  const walkSpeed = 5.4;
  const runSpeed = 9.2;

  const roamWorld = createRoamWorld({ scene, lowDetail: isLowDetail });

  function isOnBridge(x, z) {
    for (const b of bridgeSpecs) {
      const dx = x - b.pos.x;
      const dz = z - b.pos.z;
      const c = Math.cos(-b.rotY);
      const s = Math.sin(-b.rotY);
      const lx = dx * c + dz * s;
      const lz = -dx * s + dz * c;
      if (Math.abs(lx) <= 2.75 && Math.abs(lz) <= 1.35) {
        const f = Math.max(0, Math.min(1, (lx + 2.7) / 5.4));
        return Math.sin(f * Math.PI) * 0.85 + 0.16;
      }
    }
    return null;
  }

  // Ground height sampler: handles plaza, arched bridges, low shop rooftops & stream splashing!
  function sampleGroundY(x, z, currentY = playerCat.group.position.y) {
    const bridgeY = isOnBridge(x, z);
    if (bridgeY !== null) return bridgeY;

    // Stand cleanly on top of low shop & Post Office rooftops when perched/jumped up!
    if (currentCatMode === 'roam') {
      for (const b of solidBuildings) {
        if (!b.lowRoof) continue;
        if (Math.hypot(x - b.x, z - b.z) <= b.r + 0.18 && currentY >= b.roofY - 0.82) {
          return b.roofY;
        }
      }
    }

    if (Math.hypot(x, z) <= 5.25) return 0.09;
    return 0.03;
  }

  function isInStream(x, z) {
    if (isOnBridge(x, z) !== null) return false;
    return getStreamDistanceSq(x, z, 28) < 2.25;
  }

  function clampPlayerPosition(pos, currentY = pos.y) {
    // Keep within sunlit valley basin
    const r = Math.hypot(pos.x, pos.z);
    if (r > 17.5) {
      pos.x = (pos.x / r) * 17.5;
      pos.z = (pos.z / r) * 17.5;
    }
    // Slide smoothly around the Fish Fountain basin
    const fDist = Math.hypot(pos.x, pos.z);
    if (fDist < 2.55) {
      const safe = fDist < 0.01 ? 1 : fDist;
      pos.x = (pos.x / safe) * 2.55;
      pos.z = (pos.z / safe) * 2.55;
    }
    // Never walk through house or shop walls (when high enough above a low roof, allow rooftop strolling!)
    for (const b of solidBuildings) {
      const onThisRoof =
        currentCatMode === 'roam' && b.lowRoof && currentY >= b.roofY - 0.82;
      if (onThisRoof) continue;
      const dx = pos.x - b.x;
      const dz = pos.z - b.z;
      const d = Math.hypot(dx, dz);
      const minR = b.r + 0.42;
      if (d < minR) {
        const safe = d < 0.001 ? 1 : d;
        pos.x = b.x + (dx / safe) * minR;
        pos.z = b.z + (dz / safe) * minR;
      }
    }
  }

  function triggerJump() {
    if (!isGrounded) return;
    actionPose = null;
    idleTimer = 0;
    // Playful rooftop hop boost when jumping right next to a low shop or Post Office roof!
    let nearLowRoof = false;
    if (currentCatMode === 'roam') {
      for (const b of solidBuildings) {
        if (b.lowRoof && Math.hypot(playerCat.group.position.x - b.x, playerCat.group.position.z - b.z) < b.r + 1.45) {
          nearLowRoof = true;
          break;
        }
      }
    }
    jumpVel = nearLowRoof ? 8.6 : 6.4;
    isGrounded = false;
    if (isInStream(playerCat.group.position.x, playerCat.group.position.z)) {
      roamWorld.spawnSplash(playerCat.group.position.x, 0.04, playerCat.group.position.z, isMuted, isReducedMotion);
    }
  }

  function checkNearbyHouse() {
    if (currentCatMode === 'roam') {
      if (lastNearbySubjectId !== null) {
        lastNearbySubjectId = null;
        if (typeof onNearbyHouse === 'function') onNearbyHouse(null);
      }
      return null;
    }
    let bestId = null;
    let bestDist = 3.6;
    for (const [subId, h] of houseDoors.entries()) {
      const d = Math.hypot(
        playerCat.group.position.x - h.doorWorldPos.x,
        playerCat.group.position.z - h.doorWorldPos.z
      );
      if (d < bestDist) {
        bestDist = d;
        bestId = subId;
      }
    }
    for (const [shopId, sd] of shopDoors.entries()) {
      const d = Math.hypot(
        playerCat.group.position.x - sd.doorWorldPos.x,
        playerCat.group.position.z - sd.doorWorldPos.z
      );
      if (d < bestDist) {
        bestDist = d;
        bestId = shopId;
      }
    }
    if (bestId !== lastNearbySubjectId) {
      lastNearbySubjectId = bestId;
      if (typeof onNearbyHouse === 'function') onNearbyHouse(bestId);
    }
    return bestId;
  }

  focusTargets['my-cat'] = {
    cam: new THREE.Vector3(-1.35 + 2.2, 2.35, 4.35 + 4.4),
    target: new THREE.Vector3(-1.35, 0.72, 4.35),
    info: {
      id: 'my-cat',
      kind: 'player',
      title: 'You (Pink Cat)',
      badge: 'Playable Character',
      description: 'Use Arrow keys, WASD, or tap anywhere on the ground to stroll around! Walk near any house and press E (or click a house) to step inside.',
    },
  };

  // --- Walking NPC cats strolling along the plaza & paths (NEVER block clicks!) ---
  const walkingCats = [];
  if (!isLowDetail) {
    const walkerDefs = [
      {
        profile: { name: 'Cinnamon', furBase: '#b87d56', furStripe: '#7d4d30', furLight: '#dfc0a4', cream: 0xfef3e6, collar: 0x89b79f, earInner: 0xefadba },
        curve: new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(3.15, 0.06, 0),
            new THREE.Vector3(2.2, 0.06, 2.2),
            new THREE.Vector3(0, 0.06, 3.15),
            new THREE.Vector3(-2.2, 0.06, 2.2),
            new THREE.Vector3(-3.15, 0.06, 0),
            new THREE.Vector3(-2.2, 0.06, -2.2),
            new THREE.Vector3(0, 0.06, -3.15),
            new THREE.Vector3(2.2, 0.06, -2.2),
          ],
          true
        ),
        speed: 0.032,
        offset: 0.0,
      },
      {
        profile: { name: 'Pebble', furBase: '#9e9792', furStripe: '#68605b', furLight: '#cec7c2', cream: 0xfaf5ef, collar: 0xe89979, earInner: 0xebadb9 },
        curve: new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(-4.2, 0.05, 4.15),
            new THREE.Vector3(-1.4, 0.05, 4.55),
            new THREE.Vector3(1.5, 0.05, 4.5),
            new THREE.Vector3(4.1, 0.05, 4.0),
            new THREE.Vector3(1.5, 0.05, 4.5),
            new THREE.Vector3(-1.4, 0.05, 4.55),
          ],
          true
        ),
        speed: 0.044,
        offset: 0.35,
      },
    ];

    for (const w of walkerDefs) {
      const cat = createFourLeggedCat({ name: w.profile.name, profile: w.profile });
      cat.group.scale.setScalar(0.84);
      // Disable raycasting on walking cats so they NEVER block clicks on houses/fountain!
      cat.group.traverse((o) => {
        o.raycast = () => {};
      });
      scene.add(cat.group);
      walkingCats.push({
        cat,
        name: w.profile.name,
        curve: w.curve,
        speed: w.speed,
        offset: w.offset,
        pos: w.curve.getPoint(w.offset),
        followTimer: 0,
        greetCooldown: 0,
      });
    }
  }

  // --- Cute Post Office & Cat Postman (Pip) with live pending badge ---
  const postOffice = createPostOffice({
    pendingCount: pendingTaskCount,
    catBuilder: createFourLeggedCat,
  });
  postOffice.group.position.set(8.8, 0, 10.6);
  postOffice.group.rotation.y = -0.34;
  postOffice.group.scale.setScalar(0.8);
  scene.add(postOffice.group);
  pickables.push(postOffice.group);
  solidBuildings.push({ x: 8.8, z: 10.6, r: 1.65, roofY: 2.15, lowRoof: true });
  if (postOffice.postman) {
    // Let clicking Pip open the Post Office board too!
    postOffice.postman.group.traverse((o) => {
      o.userData.interactiveInfo = postOffice.group.userData.interactiveInfo;
    });
    animatedCats.push({
      cat: postOffice.postman,
      phase: 2.1,
      name: 'Pip',
      worldPos: new THREE.Vector3(8.1, 0, 12.1),
      greetCooldown: 0,
    });
  }
  focusTargets['post-office'] = {
    cam: new THREE.Vector3(6.8, 3.3, 16.5),
    target: new THREE.Vector3(8.8, 1.25, 10.6),
    info: postOffice.group.userData.interactiveInfo,
  };
  // Props, fences, flower gardens & framing trees (yarn balls are rollable in Roam Mode!)
  const pinkYarn = createGiantYarnBall({ color: 'pink', scale: 0.72 });
  pinkYarn.position.set(-7.6, 0, 4.4);
  scene.add(pinkYarn);
  roamWorld.registerYarnBall(pinkYarn, 0.48);

  const blueYarn = createGiantYarnBall({ color: 'blue', scale: 0.7 });
  blueYarn.position.set(7.8, 0, 4.1);
  scene.add(blueYarn);
  roamWorld.registerYarnBall(blueYarn, 0.46);

  const mintYarn = new THREE.Group();
  const mintBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 18, 14),
    new THREE.MeshStandardMaterial({ color: 0x99d9b8, roughness: 0.88 })
  );
  mintBall.position.y = 0.31;
  mintBall.castShadow = true;
  mintYarn.add(mintBall);
  mintYarn.position.set(-1.1, 0, 5.4);
  scene.add(mintYarn);
  roamWorld.registerYarnBall(mintYarn, 0.36);

  const fenceL = createPicketFence(3.2, 5);
  fenceL.position.set(-11.4, 0, 5.1);
  fenceL.rotation.y = 0.2;
  scene.add(fenceL);

  const fenceR = createPicketFence(3.2, 5);
  fenceR.position.set(11.4, 0, 4.4);
  fenceR.rotation.y = -0.25;
  scene.add(fenceR);

  const bushSpots = [
    [-4.9, -0.5, 0.9, 0xf2a7be],
    [4.9, -0.6, 0.88, 0xfff0a3],
    [-8.9, 4.8, 0.9, 0xf6c0a2],
    [9.1, 4.2, 0.9, 0xfff0a3],
    [-2.4, -5.2, 0.95, 0xf2a7be],
    [2.6, -5.1, 0.95, 0xd8baf5],
  ];
  const bushLimit = isLowDetail ? 4 : bushSpots.length;
  for (let i = 0; i < bushLimit; i++) {
    const [bx, bz, sc, col] = bushSpots[i];
    const bush = createFlowerBush({ scale: sc, blossomColor: col });
    bush.position.set(bx, 0, bz);
    scene.add(bush);
  }

  const treeSpots = [
    [-15.2, -6.5, 1.25, 0],
    [15.4, -6.2, 1.22, 1],
    [-16.2, -13.0, 1.4, 2],
    [-5.8, -16.8, 1.38, 1],
    [5.8, -16.6, 1.42, 0],
    [16.0, -12.8, 1.45, 2],
    [-18.8, 3.8, 1.26, 1],
    [18.8, 2.2, 1.3, 0],
    [-11.8, 13.8, 1.22, 2],
    [12.2, 13.4, 1.18, 1],
  ];
  const treeLimit = isLowDetail ? 6 : treeSpots.length;
  for (let i = 0; i < treeLimit; i++) {
    const [tx, tz, sc, hv] = treeSpots[i];
    if (getStreamDistanceSq(tx, tz, 20) < 10) continue;
    const tr = createStorybookTree({ scale: sc, hueVariant: hv });
    tr.position.set(tx, 0, tz);
    scene.add(tr);
  }

  // Sunlit puffy cumulus clouds (clickable to toggle gentle rain!)
  const clouds = [
    { mesh: createCumulusCloud({ scale: 2.5 }), base: [-20, 9.5, -36], speed: 0.1, amp: 2.0 },
    { mesh: createCumulusCloud({ scale: 2.8 }), base: [5, 10.6, -42], speed: 0.08, amp: 2.2 },
    { mesh: createCumulusCloud({ scale: 2.2 }), base: [24, 8.8, -32], speed: 0.11, amp: 1.8 },
    { mesh: createCumulusCloud({ scale: 2.0 }), base: [-32, 8.6, -30], speed: 0.09, amp: 1.6 },
    { mesh: createCumulusCloud({ scale: 2.4 }), base: [-7, 11.4, -50], speed: 0.07, amp: 2.4 },
  ];
  const cloudMats = [];
  for (const c of clouds) {
    c.mesh.position.set(...c.base);
    c.mesh.traverse((o) => {
      if (o.isMesh) {
        o.userData.interactiveInfo = { id: 'weather-cloud', kind: 'cloud' };
        if (o.material && !cloudMats.includes(o.material)) {
          cloudMats.push(o.material);
        }
      }
    });
    pickables.push(c.mesh);
    scene.add(c.mesh);
  }

  // --- Lightweight gentle 3D rain streaks (single LineSegments draw call!) ---
  const dropCount = isLowDetail ? 140 : 380;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(dropCount * 6);
  const rainSpeeds = new Float32Array(dropCount);
  const rainLen = 0.72;
  const rainSpanX = 40;
  const rainSpanZ = 34;
  const rainMaxY = 17;

  const seedDrop = (i, randY = true) => {
    const x = (Math.random() - 0.5) * rainSpanX;
    const z = (Math.random() - 0.5) * rainSpanZ + 1;
    const y = randY ? Math.random() * rainMaxY : rainMaxY + Math.random() * 2;
    const base = i * 6;
    rainPos[base] = x;
    rainPos[base + 1] = y;
    rainPos[base + 2] = z;
    rainPos[base + 3] = x - 0.14;
    rainPos[base + 4] = y - rainLen;
    rainPos[base + 5] = z + 0.04;
    rainSpeeds[i] = 10.5 + Math.random() * 4.5;
  };
  for (let i = 0; i < dropCount; i++) seedDrop(i, true);
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xdcecff,
    transparent: true,
    opacity: isRainOn ? 0.58 : 0,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = isRainOn;
  rainLines.raycast = () => {};
  scene.add(rainLines);

  // Cozy puddle ripples dancing on the stream & fountain pool during rain
  const rippleGeo = new THREE.RingGeometry(0.14, 0.22, 18);
  const ripples = [];
  const rippleSpots = [
    [-4.2, 8.2, 0.055], [-1.5, 8.7, 0.055], [1.8, 8.6, 0.055], [4.5, 7.9, 0.055],
    [-9.2, 8.0, 0.055], [9.5, 7.1, 0.055],
    [-0.95, 0.85, 0.51], [0.95, -0.75, 0.51],
  ];
  rippleSpots.forEach(([rx, rz, ry], i) => {
    const rm = new THREE.Mesh(
      rippleGeo,
      new THREE.MeshBasicMaterial({
        color: 0xe6f6ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    rm.rotation.x = -Math.PI / 2;
    rm.position.set(rx, ry, rz);
    rm.raycast = () => {};
    scene.add(rm);
    ripples.push({ mesh: rm, phase: i * 0.65 });
  });

  // Smooth weather color targets (sunny golden-hour ↔ gentle rainy lavender drizzle)
  let rainBlend = isRainOn ? 1 : 0;
  const sunTopSunny = new THREE.Color(0x98bee8);
  const sunTopRain = new THREE.Color(0x7c8ea8);
  const sunMidSunny = new THREE.Color(0xdccae0);
  const sunMidRain = new THREE.Color(0xb8c0d4);
  const sunHorSunny = new THREE.Color(0xffd7a6);
  const sunHorRain = new THREE.Color(0xcfd5e0);
  const fogSunny = new THREE.Color(0xe9d7c3);
  const fogRain = new THREE.Color(0xcfd6e2);
  const cloudSunny = new THREE.Color(0xffe8c9);
  const cloudRain = new THREE.Color(0xb5bed1);

  // Floating sunlit dust motes (skipped in Low-Detail)
  let motes = null;
  let motePhases = [];
  if (!isLowDetail) {
    const moteCount = 40;
    const moteGeo = new THREE.BufferGeometry();
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 30;
      motePos[i * 3 + 1] = 0.8 + Math.random() * 6.0;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 24;
      motePhases.push(Math.random() * Math.PI * 2);
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({
        map: createGlowTexture('rgba(255, 240, 185, 0.95)', 'rgba(255, 215, 130, 0)'),
        size: 0.28,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      })
    );
    scene.add(motes);
  }

  // --- Smooth Camera Glide ---
  let glide = null;
  function flyTo(camPos, targetPos, durationSec = 0.72) {
    if (isReducedMotion) {
      camera.position.copy(camPos);
      controls.target.copy(targetPos);
      controls.update();
      glide = null;
      return;
    }
    glide = {
      startCam: camera.position.clone(),
      endCam: camPos.clone(),
      startTarget: controls.target.clone(),
      endTarget: targetPos.clone(),
      elapsed: 0,
      duration: durationSec,
    };
  }
  controls.addEventListener('start', () => {
    glide = null;
    isOrbitDragging = true;
  });
  controls.addEventListener('end', () => {
    isOrbitDragging = false;
  });

  // Raycasting
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = null;

  const onPointerDown = (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    if (!downPos) return;
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) {
      downPos = null;
      return;
    }
    downPos = null;

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, true);
    if (hits.length > 0) {
      const info = hits[0].object.userData.interactiveInfo;
      if (info) {
        if (info.kind === 'cloud') {
          isRainOn = !isRainOn;
          if (typeof onToggleRain === 'function') onToggleRain(isRainOn);
          return;
        }
        // In ROAM MODE, never accidentally enter houses, shops, or post office!
        if (currentCatMode === 'roam') {
          if (info.kind === 'cat' && typeof onCatGreet === 'function') {
            playSoftMeow(isMuted);
            onCatGreet(info.title.split('(')[0].trim());
            return;
          }
          // Tap where you want to walk around/near the building instead!
          const pt = hits[0].point;
          const dest = new THREE.Vector3(pt.x, 0, pt.z);
          clampPlayerPosition(dest, playerCat.group.position.y);
          walkTarget = dest;
          actionPose = null;
          idleTimer = 0;
          walkMarker.position.set(dest.x, sampleGroundY(dest.x, dest.z, playerCat.group.position.y) + 0.04, dest.z);
          walkMarker.visible = true;
          return;
        }
        if (info.kind === 'post-office' && typeof onOpenPostOffice === 'function') {
          onOpenPostOffice();
          return;
        }
        if (info.kind === 'shop' && typeof onEnterShop === 'function') {
          const sd = shopDoors.get(info.id);
          if (sd) {
            walkTarget = new THREE.Vector3(sd.doorWorldPos.x, 0, sd.doorWorldPos.z);
            walkMarker.visible = false;
          }
          onEnterShop(info.id, info.shopKey, info.title);
          return;
        }
        if (info.kind === 'subject-house' && typeof onEnterHouse === 'function') {
          // Walk the pink cat right up toward the doorway as it opens!
          const h = houseDoors.get(info.subjectId);
          if (h) {
            walkTarget = new THREE.Vector3(h.doorWorldPos.x, 0, h.doorWorldPos.z);
            walkMarker.visible = false;
          }
          onEnterHouse(info.subjectId);
          return;
        }
        const focusKey = info.focusId || info.id;
        const focus = focusTargets[focusKey];
        if (focus) flyTo(focus.cam, focus.target);
        if (typeof onSelect === 'function') onSelect(info, focusKey);
      }
      return;
    }

    // Tap / Click on ground (meadow, plaza, path) → walk the pink cat there!
    const groundHits = raycaster.intersectObjects([valleyMesh, plazaMesh], false);
    if (groundHits.length > 0) {
      const pt = groundHits[0].point;
      const dest = new THREE.Vector3(pt.x, 0, pt.z);
      clampPlayerPosition(dest, playerCat.group.position.y);
      walkTarget = dest;
      actionPose = null;
      idleTimer = 0;
      pendingEnterAfterWalk = null;
      walkMarker.position.set(dest.x, sampleGroundY(dest.x, dest.z, playerCat.group.position.y) + 0.04, dest.z);
      walkMarker.visible = true;
    }
  };
  const onPointerMove = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, true);
    renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);

  // Keyboard controls: WASD / Arrow keys walk, Shift runs, Space jumps; E enters in Visit Mode!
  const keysHeld = new Set();
  const onKeyDown = (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
    const key = e.key.toLowerCase();
    if (key === 'e' && currentCatMode === 'visit' && lastNearbySubjectId) {
      e.preventDefault();
      const sd = shopDoors.get(lastNearbySubjectId);
      if (sd && typeof onEnterShop === 'function') {
        onEnterShop(sd.id, sd.shopKey, sd.title);
      } else if (typeof onEnterHouse === 'function') {
        onEnterHouse(lastNearbySubjectId);
      }
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      triggerJump();
      return;
    }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      e.preventDefault();
    }
    keysHeld.add(key);
  };
  const onKeyUp = (e) => keysHeld.delete(e.key.toLowerCase());
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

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

  // Position walking cats cleanly at frame 0 — in Roam Mode they can happily follow your pink cat!
  const positionWalkers = (tVal, dtVal = 0.016) => {
    for (const w of walkingCats) {
      if (w.greetCooldown > 0) w.greetCooldown = Math.max(0, w.greetCooldown - dtVal);
      if (w.followTimer > 0) w.followTimer = Math.max(0, w.followTimer - dtVal);

      const u = (tVal * w.speed + w.offset) % 1;
      const curvePt = w.curve.getPoint(u);
      const tan = w.curve.getTangent(u).normalize();

      if (currentCatMode === 'roam' && w.followTimer > 0) {
        const dx = playerCat.group.position.x - w.pos.x;
        const dz = playerCat.group.position.z - w.pos.z;
        const d = Math.hypot(dx, dz);
        if (d > 1.35) {
          const step = Math.min(d - 1.3, 3.3 * dtVal);
          w.pos.x += (dx / d) * step;
          w.pos.z += (dz / d) * step;
          w.pos.y = sampleGroundY(w.pos.x, w.pos.z, w.pos.y);
          w.cat.group.rotation.y = Math.atan2(dx, dz);
        }
        w.cat.group.position.set(w.pos.x, w.pos.y + Math.abs(Math.sin(tVal * 7.5)) * 0.035, w.pos.z);
        w.cat.animate(tVal * 1.35);
      } else {
        w.pos.lerp(curvePt, Math.min(1, dtVal * 3.5));
        w.cat.group.position.set(w.pos.x, curvePt.y + Math.abs(Math.sin(tVal * 6.5)) * 0.035, w.pos.z);
        w.cat.group.rotation.y = Math.atan2(tan.x, tan.z);
        w.cat.group.rotation.z = Math.sin(tVal * 6.5) * 0.035;
        w.cat.animate(tVal * 1.15);
      }

      // Friendly meow greeting when your pink cat walks close!
      if (currentCatMode === 'roam' && w.greetCooldown <= 0) {
        const gd = Math.hypot(playerCat.group.position.x - w.pos.x, playerCat.group.position.z - w.pos.z);
        if (gd < 2.25) {
          w.greetCooldown = 6.5;
          w.followTimer = 6.0;
          playSoftMeow(isMuted);
          if (typeof onCatGreet === 'function') onCatGreet(w.name);
        }
      }
    }
  };
  positionWalkers(0, 0.016);

  function tick() {
    if (isDisposed) return;
    const dt = Math.min(clock.getDelta(), 0.05);

    if (glide) {
      glide.elapsed += dt;
      const p = Math.min(1, glide.elapsed / glide.duration);
      const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      camera.position.lerpVectors(glide.startCam, glide.endCam, ease);
      controls.target.lerpVectors(glide.startTarget, glide.endTarget, ease);
      if (p >= 1) glide = null;
    }

    if (activeDoorAnim) {
      activeDoorAnim.elapsed += dt;
      const p = Math.min(1, activeDoorAnim.elapsed / activeDoorAnim.duration);
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      activeDoorAnim.pivot.rotation.y = THREE.MathUtils.lerp(
        activeDoorAnim.from,
        activeDoorAnim.to,
        ease
      );
      if (p >= 1) {
        const done = activeDoorAnim.onDone;
        activeDoorAnim = null;
        if (done) done();
      }
    }

    // --- Player Pink Cat movement (Arrow keys, WASD, D-pad, tap-to-walk, or idle roam AI) ---
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const inputDir = new THREE.Vector3();
    if (keysHeld.has('w') || keysHeld.has('arrowup')) inputDir.add(forward);
    if (keysHeld.has('s') || keysHeld.has('arrowdown')) inputDir.sub(forward);
    if (keysHeld.has('d') || keysHeld.has('arrowright')) inputDir.add(right);
    if (keysHeld.has('a') || keysHeld.has('arrowleft')) inputDir.sub(right);
    if (virtualMoveX !== 0 || virtualMoveZ !== 0) {
      inputDir.addScaledVector(right, virtualMoveX);
      inputDir.addScaledVector(forward, -virtualMoveZ);
    }

    const activeRun = isRunning || keysHeld.has('shift');
    const speedNow = activeRun ? runSpeed : walkSpeed;
    const prevX = playerCat.group.position.x;
    const prevY = playerCat.group.position.y;
    const prevZ = playerCat.group.position.z;

    playerMoving = false;
    let moveVec = null;

    if (inputDir.lengthSq() > 0) {
      walkTarget = null;
      walkMarker.visible = false;
      if (actionPose !== null) {
        actionPose = null;
        if (typeof onPoseChange === 'function') onPoseChange(null);
      }
      idleTimer = 0;
      moveVec = inputDir.normalize().multiplyScalar(speedNow * dt);
      playerMoving = true;
    } else if (walkTarget) {
      const dx = walkTarget.x - playerCat.group.position.x;
      const dz = walkTarget.z - playerCat.group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.16) {
        const step = Math.min(dist, speedNow * dt);
        moveVec = new THREE.Vector3((dx / dist) * step, 0, (dz / dist) * step);
        playerMoving = true;
        idleTimer = 0;
      } else {
        walkTarget = null;
        walkMarker.visible = false;
        if (currentCatMode === 'visit' && pendingEnterAfterWalk && typeof onEnterHouse === 'function') {
          const id = pendingEnterAfterWalk;
          pendingEnterAfterWalk = null;
          onEnterHouse(id);
        }
      }
    } else if (currentCatMode === 'roam' && !actionPose && !isReducedMotion) {
      // Autonomous cozy wandering when left idle for ~7 seconds in Roam Mode!
      idleTimer += dt;
      if (idleTimer > 7.0) {
        autoWanderTimer -= dt;
        if (autoWanderTimer <= 0) {
          const wanderSpots = [
            new THREE.Vector3(-4.2, 0, 2.2),
            new THREE.Vector3(4.0, 0, 2.0),
            new THREE.Vector3(-6.2, 0, 7.6),
            new THREE.Vector3(5.8, 0, 7.2),
            new THREE.Vector3(-1.2, 0, 5.2),
            new THREE.Vector3(2.8, 0, -4.4),
            new THREE.Vector3(-2.6, 0, -4.5),
          ];
          walkTarget = wanderSpots[Math.floor(Math.random() * wanderSpots.length)].clone();
          autoWanderTimer = 5.5 + Math.random() * 4;
        }
      }
    }

    if (moveVec) {
      playerCat.group.position.x += moveVec.x;
      playerCat.group.position.z += moveVec.z;
      clampPlayerPosition(playerCat.group.position, playerCat.group.position.y);

      const targetYaw = Math.atan2(moveVec.x, moveVec.z);
      let diff = targetYaw - playerCat.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerCat.group.rotation.y += diff * Math.min(1, dt * 12);

      // Update dynamic "My Cat" focus camera anchor
      focusTargets['my-cat'].cam.set(
        playerCat.group.position.x + 2.2,
        playerCat.group.position.y + 2.35,
        playerCat.group.position.z + 4.4
      );
      focusTargets['my-cat'].target.set(
        playerCat.group.position.x,
        playerCat.group.position.y + 0.72,
        playerCat.group.position.z
      );

      checkNearbyHouse();
    }

    // Jump physics + ground/rooftop/stream elevation
    const groundY = sampleGroundY(playerCat.group.position.x, playerCat.group.position.z, playerCat.group.position.y);
    if (!isGrounded) {
      jumpVel -= 18.5 * dt;
      playerYOffset += jumpVel * dt;
      const nextY = Math.max(groundY, prevY + jumpVel * dt);
      if (nextY <= groundY + 0.01 && jumpVel <= 0) {
        playerCat.group.position.y = groundY;
        isGrounded = true;
        jumpVel = 0;
        playerYOffset = 0;
        if (isInStream(playerCat.group.position.x, playerCat.group.position.z) || (rainBlend > 0.2 && roamWorld.isInPuddle(playerCat.group.position.x, playerCat.group.position.z))) {
          roamWorld.spawnSplash(playerCat.group.position.x, groundY, playerCat.group.position.z, isMuted, isReducedMotion);
        }
      } else {
        playerCat.group.position.y = nextY;
      }
    } else {
      playerCat.group.position.y = groundY;
    }

    // Smooth camera follow in Roam Mode while not dragging OrbitControls
    if (currentCatMode === 'roam' && !isOrbitDragging && !glide) {
      const dx = playerCat.group.position.x - prevX;
      const dy = playerCat.group.position.y - prevY;
      const dz = playerCat.group.position.z - prevZ;
      if (Math.abs(dx) + Math.abs(dz) > 0.0005 || Math.abs(dy) > 0.001) {
        camera.position.x += dx;
        camera.position.y += dy * 0.4;
        camera.position.z += dz;
        controls.target.x += dx;
        controls.target.y += dy * 0.4;
        controls.target.z += dz;
      }
    }

    // Cute paw prints on land + splashing in stream & rain puddles!
    if (currentCatMode === 'roam' && playerMoving && isGrounded) {
      const inWater = isInStream(playerCat.group.position.x, playerCat.group.position.z);
      const inPuddle = rainBlend > 0.2 && roamWorld.isInPuddle(playerCat.group.position.x, playerCat.group.position.z);
      if (inWater || inPuddle) {
        splashTimer += dt;
        if (splashTimer > (activeRun ? 0.16 : 0.28)) {
          splashTimer = 0;
          roamWorld.spawnSplash(playerCat.group.position.x, groundY, playerCat.group.position.z, isMuted, isReducedMotion);
        }
      } else {
        pawTimer += dt;
        if (pawTimer > (activeRun ? 0.13 : 0.22)) {
          pawTimer = 0;
          roamWorld.leavePawPrint(playerCat.group.position.x, groundY, playerCat.group.position.z, playerCat.group.rotation.y);
        }
      }
    }

    // Check friendly greeting cooldown on resident house cats + Pip
    if (currentCatMode === 'roam') {
      for (const item of animatedCats) {
        if (item.greetCooldown > 0) item.greetCooldown = Math.max(0, item.greetCooldown - dt);
        if (item.worldPos && item.greetCooldown <= 0) {
          const d = Math.hypot(playerCat.group.position.x - item.worldPos.x, playerCat.group.position.z - item.worldPos.z);
          if (d < 2.2) {
            item.greetCooldown = 7.0;
            playSoftMeow(isMuted);
            if (typeof onCatGreet === 'function') onCatGreet(item.name || 'Cat');
          }
        }
      }
    }

    if (walkMarker.visible && !isReducedMotion) {
      const mp = 1 + Math.sin(performance.now() * 0.008) * 0.16;
      walkMarker.scale.set(mp, mp, 1);
    }

    // --- Smooth Weather Transition (sunny ↔ gentle cozy rain) ---
    const targetRain = isRainOn ? 1 : 0;
    rainBlend += (targetRain - rainBlend) * Math.min(1, dt * (isReducedMotion ? 20 : 2.6));
    if (Math.abs(targetRain - rainBlend) < 0.004) rainBlend = targetRain;

    const u = skyDome.material.uniforms;
    u.topColor.value.copy(sunTopSunny).lerp(sunTopRain, rainBlend);
    u.midColor.value.copy(sunMidSunny).lerp(sunMidRain, rainBlend);
    u.horizonColor.value.copy(sunHorSunny).lerp(sunHorRain, rainBlend);
    scene.fog.color.copy(fogSunny).lerp(fogRain, rainBlend);
    scene.fog.density = 0.0108 + rainBlend * 0.0058;
    sunLight.intensity = 2.25 - rainBlend * 0.85;
    hemiLight.intensity = 1.18 - rainBlend * 0.14;
    for (const cm of cloudMats) {
      cm.color.copy(cloudSunny).lerp(cloudRain, rainBlend);
      cm.emissiveIntensity = 0.28 - rainBlend * 0.18;
    }

    rainLines.visible = rainBlend > 0.02;
    rainMat.opacity = rainBlend * 0.62;
    if (rainLines.visible && !isReducedMotion) {
      const rAttr = rainGeo.attributes.position;
      const arr = rAttr.array;
      for (let i = 0; i < dropCount; i++) {
        const base = i * 6;
        const dy = rainSpeeds[i] * dt;
        arr[base] -= 0.16 * dy;
        arr[base + 1] -= dy;
        arr[base + 3] -= 0.16 * dy;
        arr[base + 4] -= dy;
        if (arr[base + 1] < 0) seedDrop(i, false);
      }
      rAttr.needsUpdate = true;
    }

    for (const rip of ripples) {
      if (rainBlend > 0.05 && !isReducedMotion) {
        const p = (simTime * 0.95 + rip.phase) % 1;
        rip.mesh.scale.setScalar(0.6 + p * 2.2);
        rip.mesh.material.opacity = (1 - p) * rainBlend * 0.52;
      } else {
        rip.mesh.material.opacity = 0;
      }
    }

    if (!isReducedMotion) {
      simTime += dt;
      const catPose = !isGrounded
        ? 'jump'
        : actionPose
        ? actionPose
        : playerMoving
        ? activeRun
          ? 'run'
          : 'walk'
        : 'idle';
      playerCat.animate(simTime, catPose, false);

      for (const item of animatedCats) item.cat.animate(simTime + item.phase);
      positionWalkers(simTime, dt);
      roamWorld.update({
        dt,
        simTime,
        rainBlend,
        playerPos: playerCat.group.position,
        playerJumping: !isGrounded,
        muted: isMuted,
        reducedMotion: false,
      });

      const pulse = 1 + Math.sin(simTime * 3.2) * 0.035;
      fountain.splashRing.scale.set(pulse, pulse, 1);
      fountain.jets.forEach((j, i) => {
        j.scale.y = 1 + Math.sin(simTime * 4.5 + i) * 0.03;
      });

      for (const ch of animatedChimneys) {
        const p1 = (simTime * 0.32 + ch.phase) % 1;
        const p2 = (simTime * 0.32 + ch.phase + 0.5) % 1;
        ch.puff1.position.y = ch.baseY + p1 * 1.1;
        ch.puff1.scale.setScalar(0.65 + p1 * 0.6);
        ch.puff1.material.opacity = (1 - p1) * 0.72;
        ch.puff2.position.y = ch.baseY + p2 * 1.1;
        ch.puff2.scale.setScalar(0.65 + p2 * 0.6);
        ch.puff2.material.opacity = (1 - p2) * 0.72;
      }

      clouds.forEach((c, i) => {
        c.mesh.position.x = c.base[0] + Math.sin(simTime * c.speed + i * 1.3) * c.amp;
        c.mesh.position.y = c.base[1] + Math.cos(simTime * c.speed * 0.7 + i) * 0.25;
      });

      if (motes) {
        const attr = motes.geometry.attributes.position;
        for (let i = 0; i < motePhases.length; i++) {
          attr.setY(i, attr.getY(i) + Math.sin(simTime * 0.7 + motePhases[i]) * 0.0024);
        }
        attr.needsUpdate = true;
      }
    } else {
      playerCat.animate(0, actionPose || 'idle', true);
      roamWorld.update({
        dt,
        simTime,
        rainBlend,
        playerPos: playerCat.group.position,
        playerJumping: !isGrounded,
        muted: isMuted,
        reducedMotion: true,
      });
    }

    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }

  tick();

  return {
    getCameraState() {
      return { cam: camera.position.clone(), target: controls.target.clone() };
    },
    focusById(id) {
      if (id === 'square') {
        const w = hostEl.clientWidth || window.innerWidth;
        const h = hostEl.clientHeight || 600;
        flyTo(getOverviewCamPos(w / Math.max(1, h)), DEFAULT_TARGET);
        return focusTargets.square.info;
      }
      const target = focusTargets[id];
      if (!target) return null;
      flyTo(target.cam, target.target);
      return target.info;
    },
    resetView() {
      const w = hostEl.clientWidth || window.innerWidth;
      const h = hostEl.clientHeight || 600;
      flyTo(getOverviewCamPos(w / Math.max(1, h)), DEFAULT_TARGET);
    },
    swingDoorOpen(subjectId, { onEntered } = {}) {
      const h = houseDoors.get(subjectId);
      if (!h) {
        if (onEntered) onEntered();
        return false;
      }
      if (isReducedMotion) {
        h.doorPivot.rotation.y = -1.95;
        if (onEntered) onEntered();
        return true;
      }
      flyTo(h.doorCamClose, h.doorWorldPos, 0.56);
      activeDoorAnim = {
        pivot: h.doorPivot,
        from: h.doorPivot.rotation.y,
        to: -1.95,
        elapsed: 0,
        duration: 0.48,
        onDone: () => {
          flyTo(h.doorCamInside, h.doorWorldPos.clone().add(new THREE.Vector3(0, 0.08, -0.45)), 0.42);
          setTimeout(() => {
            if (!isDisposed && onEntered) onEntered();
          }, 260);
        },
      };
      return true;
    },
    hasHouse(subjectId) {
      return houseDoors.has(subjectId);
    },
    swingShopDoorOpen(shopId, { onEntered } = {}) {
      const s = shopDoors.get(shopId);
      if (!s) {
        if (onEntered) onEntered();
        return false;
      }
      if (isReducedMotion) {
        s.doorPivot.rotation.y = -1.95;
        if (onEntered) onEntered();
        return true;
      }
      flyTo(s.doorCamClose, s.doorWorldPos, 0.56);
      activeDoorAnim = {
        pivot: s.doorPivot,
        from: s.doorPivot.rotation.y,
        to: -1.95,
        elapsed: 0,
        duration: 0.48,
        onDone: () => {
          flyTo(s.doorCamInside, s.doorWorldPos.clone().add(new THREE.Vector3(0, 0.08, -0.45)), 0.42);
          setTimeout(() => {
            if (!isDisposed && onEntered) onEntered();
          }, 260);
        },
      };
      return true;
    },
    closeAllDoors() {
      for (const h of houseDoors.values()) h.doorPivot.rotation.y = 0;
      for (const s of shopDoors.values()) s.doorPivot.rotation.y = 0;
      activeDoorAnim = null;
    },
    getPlayerPosition() {
      return playerCat.group.position.clone();
    },
    setPendingTaskCount(count) {
      postOffice.setPendingCount(count);
    },
    setRainOn(val) {
      isRainOn = Boolean(val);
    },
    setMuted(val) {
      isMuted = Boolean(val);
    },
    setCatMode(mode) {
      currentCatMode = mode === 'roam' ? 'roam' : 'visit';
      if (currentCatMode === 'visit') {
        actionPose = null;
        isRunning = false;
        // Close doors & clear roam prompts when switching back to visit
        for (const w of walkingCats) w.followTimer = 0;
        checkNearbyHouse();
      } else {
        for (const h of houseDoors.values()) h.doorPivot.rotation.y = 0;
        for (const s of shopDoors.values()) s.doorPivot.rotation.y = 0;
        checkNearbyHouse();
        // Smooth elevated focus onto your roaming pink cat (clears lampposts & roofs!)
        flyTo(
          new THREE.Vector3(playerCat.group.position.x + 2.2, playerCat.group.position.y + 5.2, playerCat.group.position.z + 9.4),
          new THREE.Vector3(playerCat.group.position.x, playerCat.group.position.y + 0.65, playerCat.group.position.z),
          0.65
        );
      }
    },
    setRunning(val) {
      isRunning = Boolean(val);
    },
    jump: triggerJump,
    setActionPose(pose) {
      actionPose = ['sit', 'stretch', 'nap'].includes(pose) ? pose : null;
      if (actionPose) {
        walkTarget = null;
        walkMarker.visible = false;
        idleTimer = 0;
      }
    },
    setVirtualInput(x, z) {
      virtualMoveX = Number(x) || 0;
      virtualMoveZ = Number(z) || 0;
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
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      roamWorld.dispose();
      controls.dispose();
      renderer.dispose();
      hostEl.innerHTML = '';
    },
  };
}
