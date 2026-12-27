/**
 * Lightweight cozy themed interior rooms for all 4 village shops
 * (Cat Café, Fish Bakery, Yarn Store, Bookshop).
 * Your pink cat visits inside every shop — interactive activities plug in next!
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createPlayerPinkCat } from './playerCat.js';
import { createPlasterTexture, createWoodTexture, createYarnTexture } from './textures.js';

const SHOP_THEMES = {
  cafe: {
    name: 'Cat Café',
    wallColor: 0xf9eaee,
    rugColor: 0xe6bcc6,
    accentHex: 0xc97b8e,
    note: 'Cosy cat café counter is open! Calming café activity arrives in Step 7.',
  },
  bakery: {
    name: 'Fish Bakery',
    wallColor: 0xfaeedc,
    rugColor: 0xe9c9ab,
    accentHex: 0xcf7c52,
    note: 'Warm ovens are glowing! Cupcake frosting & toppings decorating arrives in Step 4.',
  },
  yarn: {
    name: 'Yarn Store',
    wallColor: 0xf0eaf8,
    rugColor: 0xd0c2e6,
    accentHex: 0x8f7eb5,
    note: 'Soft baskets of pastel yarn! Calming Yarn Store activity arrives in Step 7.',
  },
  books: {
    name: 'Bookshop',
    wallColor: 0xeaf2e8,
    rugColor: 0xbfd4b8,
    accentHex: 0x6c9678,
    note: 'Quiet oak shelves! K-drama book shelf & reading statuses arrive in Step 5.',
  },
};

export function getShopTheme(shopKey) {
  return SHOP_THEMES[shopKey] || SHOP_THEMES.cafe;
}

export function createShopInteriorEngine({
  hostEl,
  shopKey = 'cafe',
  lowDetail = false,
  reducedMotion = false,
}) {
  let isDisposed = false;
  let isReducedMotion = reducedMotion;
  const theme = getShopTheme(shopKey);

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
  scene.background = new THREE.Color(theme.wallColor);
  scene.fog = new THREE.FogExp2(theme.wallColor, 0.025);

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 60);
  camera.position.set(0, 3.3, 6.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.25, -1.0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3.2;
  controls.maxDistance = 9.8;
  controls.minPolarAngle = Math.PI * 0.2;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minAzimuthAngle = -Math.PI * 0.36;
  controls.maxAzimuthAngle = Math.PI * 0.36;
  controls.update();

  scene.add(new THREE.HemisphereLight(0xfff5e4, 0x8f6b4b, 1.35));
  const sun = new THREE.DirectionalLight(0xffe1ad, 1.6);
  sun.position.set(-4, 6, 4);
  sun.castShadow = !lowDetail;
  scene.add(sun);

  // Room shell
  const floorTex = createWoodTexture('#b58559', '#7d5634', 8);
  floorTex.repeat.set(3, 3);
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.84 });
  const wallMat = new THREE.MeshStandardMaterial({
    map: createPlasterTexture(),
    color: theme.wallColor,
    roughness: 0.92,
  });
  const beamMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#6b4b38', '#4a3224', 0),
    roughness: 0.86,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: theme.accentHex, roughness: 0.72 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.24, 8.2), floorMat);
  floor.position.y = -0.12;
  floor.receiveShadow = true;
  scene.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.6, 4.8, 0.34), wallMat);
  backWall.position.set(0, 2.4, -3.9);
  scene.add(backWall);
  for (const s of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.34, 4.8, 8.2), wallMat);
    sw.position.set(s * 5.15, 2.4, 0);
    scene.add(sw);
    const ws = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.05, 8.2), beamMat);
    ws.position.set(s * 5.12, 0.525, 0);
    scene.add(ws);
  }
  const bws = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.05, 0.38), beamMat);
  bws.position.set(0, 0.525, -3.87);
  scene.add(bws);

  // Two warm glowing windows
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffefc6,
    emissive: 0xffd080,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  for (const wx of [-3.3, 3.3]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.85, 0.16), beamMat);
    f.position.set(wx, 2.65, -3.68);
    scene.add(f);
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.58, 0.08), winMat);
    p.position.set(wx, 2.65, -3.62);
    scene.add(p);
  }

  // Shop rug
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5, 2.55, 0.04, 32),
    new THREE.MeshStandardMaterial({ color: theme.rugColor, roughness: 0.96 })
  );
  rug.position.set(0, 0.02, 0.2);
  rug.receiveShadow = true;
  scene.add(rug);

  // Shop-themed hero counter / prop display
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.02, 1.15), beamMat);
  counter.position.set(0, 0.51, -2.0);
  counter.castShadow = true;
  counter.receiveShadow = true;
  scene.add(counter);

  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.12, 1.32),
    new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.65 })
  );
  counterTop.position.set(0, 1.05, -2.0);
  scene.add(counterTop);

  if (shopKey === 'bakery') {
    for (const cx of [-0.95, 0, 0.95]) {
      const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.24, 12), accentMat);
      liner.position.set(cx, 1.23, -2.0);
      scene.add(liner);
      const icing = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 10),
        new THREE.MeshStandardMaterial({ color: cx === 0 ? 0xf7b9ce : 0xfff0c2, roughness: 0.6 })
      );
      icing.position.set(cx, 1.38, -2.0);
      scene.add(icing);
    }
  } else if (shopKey === 'yarn') {
    for (const [yx, col] of [[-1.0, '#e084a0'], [0, '#7fa8cc'], [1.0, '#edd077']]) {
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 14, 12),
        new THREE.MeshStandardMaterial({ map: createYarnTexture(col, '#7c6572', '#fff0e6'), roughness: 0.9 })
      );
      ball.position.set(yx, 1.4, -2.0);
      scene.add(ball);
    }
  } else if (shopKey === 'books') {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.5, 0.52), beamMat);
    shelf.position.set(0, 1.25, -3.4);
    scene.add(shelf);
    const cols = [0xd9846c, 0x85a9cc, 0xdfb65c, 0xb39fe0, 0x86b58f, 0xda94a8];
    for (let r = 0; r < 3; r++) {
      for (let b = 0; b < 9; b++) {
        const bk = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.44, 0.34),
          new THREE.MeshStandardMaterial({ color: cols[(r * 3 + b) % cols.length], roughness: 0.78 })
        );
        bk.position.set(-1.35 + b * 0.34, 0.75 + r * 0.68, -3.28);
        scene.add(bk);
      }
    }
  } else {
    // Café mugs & teapot silhouette
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), accentMat);
    pot.position.set(-0.4, 1.32, -2.0);
    scene.add(pot);
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.5 })
    );
    mug.position.set(0.45, 1.22, -2.0);
    scene.add(mug);
  }

  // Your playful pink cat visiting inside the shop!
  const myCat = createPlayerPinkCat();
  myCat.group.position.set(0, 0.04, 0.75);
  myCat.group.rotation.y = 0.2;
  myCat.group.scale.setScalar(1.3);
  scene.add(myCat.group);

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
    if (!isReducedMotion) {
      simTime += dt;
      myCat.animate(simTime, false, false);
    }
    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }
  tick();

  return {
    setReducedMotion(val) {
      isReducedMotion = Boolean(val);
    },
    dispose() {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
      hostEl.innerHTML = '';
    },
  };
}
