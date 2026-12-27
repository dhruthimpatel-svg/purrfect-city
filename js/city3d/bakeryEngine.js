/**
 * Interactive 3D Cupcake Decorating Engine inside the Fish Bakery!
 * Calming, cozy, zero scores, zero timers — decorate cupcakes with liner colours,
 * frosting swirls, sprinkles, and cute toppers, and save them to the bakery shelf.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createPlayerPinkCat } from './playerCat.js';
import { createPlasterTexture, createWoodTexture } from './textures.js';

export const BAKERY_OPTIONS = {
  liners: [
    { id: 'vanilla', label: 'Vanilla', hex: 0xebd0a7 },
    { id: 'blush', label: 'Blush', hex: 0xf4b6c8 },
    { id: 'mint', label: 'Mint', hex: 0xaad6ba },
    { id: 'lavender', label: 'Lavender', hex: 0xcab8eb },
    { id: 'sky', label: 'Sky', hex: 0xa9cde8 },
    { id: 'cocoa', label: 'Cocoa', hex: 0x8f664d },
  ],
  frostings: [
    { id: 'strawberry', label: 'Strawberry', hex: 0xf7a8c2 },
    { id: 'vanilla', label: 'Vanilla', hex: 0xfff6e5 },
    { id: 'matcha', label: 'Matcha', hex: 0xaed4a6 },
    { id: 'blueberry', label: 'Blueberry', hex: 0x9ec0e8 },
    { id: 'lemon', label: 'Lemon', hex: 0xffe896 },
    { id: 'lavender', label: 'Lavender', hex: 0xcbb8f0 },
    { id: 'mocha', label: 'Mocha', hex: 0x8c5e42 },
  ],
  sprinkles: [
    { id: 'none', label: 'None' },
    { id: 'rainbow', label: 'Rainbow' },
    { id: 'gold', label: 'Gold stars' },
    { id: 'pearls', label: 'Rose pearls' },
    { id: 'choco', label: 'Cocoa chips' },
  ],
  toppers: [
    { id: 'none', label: 'None' },
    { id: 'cherry', label: 'Cherry' },
    { id: 'strawberry', label: 'Strawberry' },
    { id: 'catears', label: 'Cat ears' },
    { id: 'star', label: 'Star' },
    { id: 'fish', label: 'Fish cookie' },
  ],
};

function findHex(list, id, fallback) {
  return list.find((o) => o.id === id)?.hex ?? fallback;
}

/**
 * Reusable 3D cupcake mesh builder driven by `{ liner, frosting, sprinkles, topper }`.
 */
export function buildCupcakeMesh(config) {
  const group = new THREE.Group();
  const linerHex = findHex(BAKERY_OPTIONS.liners, config.liner, 0xebd0a7);
  const frostHex = findHex(BAKERY_OPTIONS.frostings, config.frosting, 0xf7a8c2);

  // Fluted paper liner cup
  const liner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.34, 0.44, 18),
    new THREE.MeshStandardMaterial({ color: linerHex, roughness: 0.85 })
  );
  liner.position.y = 0.22;
  group.add(liner);

  // Golden baked sponge muffin rim peeking out
  const sponge = new THREE.Mesh(
    new THREE.SphereGeometry(0.44, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xe6bd82, roughness: 0.9 })
  );
  sponge.scale.y = 0.4;
  sponge.position.y = 0.44;
  group.add(sponge);

  // Layered creamy frosting swirl
  const frostMat = new THREE.MeshStandardMaterial({ color: frostHex, roughness: 0.52 });
  const swirl1 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.145, 12, 22), frostMat);
  swirl1.rotation.x = Math.PI / 2;
  swirl1.position.y = 0.56;
  group.add(swirl1);

  const swirl2 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.13, 12, 20), frostMat);
  swirl2.rotation.x = Math.PI / 2;
  swirl2.position.y = 0.72;
  group.add(swirl2);

  const swirl3 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), frostMat);
  swirl3.scale.set(1, 0.92, 1);
  swirl3.position.y = 0.85;
  group.add(swirl3);

  const peak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 12), frostMat);
  peak.position.y = 0.99;
  group.add(peak);

  // --- Sprinkles ---
  if (config.sprinkles && config.sprinkles !== 'none') {
    const palMap = {
      rainbow: [0xf78da7, 0xffe07d, 0x7fd4b0, 0x8cbdf2, 0xcab0f2],
      gold: [0xffd86b, 0xffe999],
      pearls: [0xfff0f5, 0xf7b9ce],
      choco: [0x593a28, 0x754e37],
    };
    const pal = palMap[config.sprinkles] || palMap.rainbow;
    const isRound = config.sprinkles === 'pearls';
    const isStar = config.sprinkles === 'gold';
    const spGeo = isRound
      ? new THREE.SphereGeometry(0.032, 8, 6)
      : isStar
      ? new THREE.OctahedronGeometry(0.034, 0)
      : new THREE.CapsuleGeometry(0.015, 0.052, 4, 6);

    const tiers = [
      { count: 14, r: 0.458, y: 0.615, tilt: 0.55 },
      { count: 10, r: 0.342, y: 0.775, tilt: 0.65 },
      { count: 6, r: 0.175, y: 0.905, tilt: 0.78 },
    ];
    let colorIdx = 0;
    for (const tier of tiers) {
      for (let i = 0; i < tier.count; i++) {
        const a = (i / tier.count) * Math.PI * 2 + tier.y * 2.1;
        const sp = new THREE.Mesh(
          spGeo,
          new THREE.MeshStandardMaterial({
            color: pal[colorIdx % pal.length],
            roughness: isStar ? 0.25 : isRound ? 0.28 : 0.52,
            metalness: isStar ? 0.52 : 0.05,
            emissive: isStar ? 0xffc84a : 0x000000,
            emissiveIntensity: isStar ? 0.18 : 0,
          })
        );
        colorIdx++;
        const ny = (Math.sin(i * 2.3 + tier.r * 5) * 0.028);
        sp.position.set(Math.cos(a) * tier.r, tier.y + ny, Math.sin(a) * tier.r);
        if (isStar) {
          sp.scale.set(1, 0.45, 1);
          sp.rotation.set(Math.sin(a) * tier.tilt, a, -Math.cos(a) * tier.tilt);
        } else if (!isRound) {
          // Rest jimmies tangentially along the swirl surface
          sp.rotation.set(Math.sin(a) * 0.4, a + (i % 2 === 0 ? 0.6 : -0.6), Math.PI / 2 - 0.35);
        }
        group.add(sp);
      }
    }
  }

  // --- Cute Toppers ---
  if (config.topper === 'cherry') {
    const cherry = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xc93b4b, roughness: 0.22 })
    );
    cherry.position.set(0, 1.07, 0);
    group.add(cherry);
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.18, 0),
      new THREE.Vector3(0.04, 1.32, 0.02),
      new THREE.Vector3(0.14, 1.4, 0.0),
    ]);
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(stemCurve, 8, 0.016, 6, false),
      new THREE.MeshStandardMaterial({ color: 0x5d8242 })
    );
    group.add(stem);
  } else if (config.topper === 'strawberry') {
    // Plump rounded strawberry sitting snugly upright with seeds & leaf calyx
    const sGroup = new THREE.Group();
    sGroup.position.set(0, 1.09, 0);
    sGroup.rotation.z = -0.14;

    const berryPts = [
      new THREE.Vector2(0.001, -0.11),
      new THREE.Vector2(0.085, -0.105),
      new THREE.Vector2(0.145, -0.04),
      new THREE.Vector2(0.15, 0.05),
      new THREE.Vector2(0.105, 0.14),
      new THREE.Vector2(0.045, 0.195),
      new THREE.Vector2(0.001, 0.21),
    ];
    const berryMat = new THREE.MeshStandardMaterial({ color: 0xe04860, roughness: 0.42 });
    const berry = new THREE.Mesh(new THREE.LatheGeometry(berryPts, 18), berryMat);
    sGroup.add(berry);

    // Cute pale-yellow seeds around the berry
    const seedMat = new THREE.MeshStandardMaterial({ color: 0xffe6a3, roughness: 0.5 });
    const seedGeo = new THREE.SphereGeometry(0.012, 6, 5);
    const seedRings = [
      { y: -0.03, r: 0.145, n: 7 },
      { y: 0.06, r: 0.144, n: 7 },
      { y: 0.135, r: 0.104, n: 5 },
    ];
    for (const sr of seedRings) {
      for (let i = 0; i < sr.n; i++) {
        const a = (i / sr.n) * Math.PI * 2 + sr.y * 8;
        const seed = new THREE.Mesh(seedGeo, seedMat);
        seed.position.set(Math.cos(a) * sr.r, sr.y, Math.sin(a) * sr.r);
        seed.scale.set(0.7, 1.3, 0.7);
        sGroup.add(seed);
      }
    }

    // Star-shaped leafy calyx on top + tiny stem
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x5ea355, roughness: 0.65 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.11, 6), leafMat);
      leaf.scale.z = 0.35;
      leaf.position.set(Math.cos(a) * 0.048, 0.2, Math.sin(a) * 0.048);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -a + Math.PI / 2;
      leaf.rotation.x = 1.25;
      sGroup.add(leaf);
    }
    const sStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.075, 6), leafMat);
    sStem.position.set(0, 0.24, 0);
    sGroup.add(sStem);

    group.add(sGroup);
  } else if (config.topper === 'catears') {
    const biscuitMat = new THREE.MeshStandardMaterial({ color: 0x7a513e, roughness: 0.7 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf7b9ce, roughness: 0.7 });
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 8), biscuitMat);
      ear.scale.z = 0.48;
      ear.position.set(s * 0.19, 1.0, 0);
      ear.rotation.z = -s * 0.35;
      group.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.15, 6), pinkMat);
      inner.scale.z = 0.35;
      inner.position.set(s * 0.185, 0.99, 0.04);
      inner.rotation.z = -s * 0.35;
      group.add(inner);
    }
  } else if (config.topper === 'star') {
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffdf70,
      emissive: 0xffbc42,
      emissiveIntensity: 0.4,
      roughness: 0.28,
      metalness: 0.35,
    });
    const st1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), starMat);
    st1.scale.set(0.6, 1.2, 0.4);
    st1.position.y = 1.18;
    group.add(st1);
    const st2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), starMat);
    st2.scale.set(1.2, 0.6, 0.4);
    st2.position.y = 1.18;
    group.add(st2);
  } else if (config.topper === 'fish') {
    const cookieMat = new THREE.MeshStandardMaterial({ color: 0xdca564, roughness: 0.78 });
    const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), cookieMat);
    fBody.scale.set(1.3, 0.78, 0.32);
    fBody.position.set(-0.04, 1.12, 0);
    fBody.rotation.z = 0.22;
    group.add(fBody);
    const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.2, 3), cookieMat);
    fTail.scale.z = 0.3;
    fTail.rotation.z = Math.PI / 2 + 0.22;
    fTail.position.set(0.18, 1.07, 0);
    group.add(fTail);
  }

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

export function createBakeryEngine({
  hostEl,
  initialConfig,
  savedShelf = [],
  lowDetail = false,
  reducedMotion = false,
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
  scene.background = new THREE.Color(0xfaeedc);
  scene.fog = new THREE.FogExp2(0xfaeedc, 0.024);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
  camera.position.set(0.6, 3.05, 5.4);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0.35, 1.55, -0.2);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.8;
  controls.maxDistance = 8.8;
  controls.minPolarAngle = Math.PI * 0.16;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.update();

  scene.add(new THREE.HemisphereLight(0xfff5e4, 0x997454, 1.4));
  const sun = new THREE.DirectionalLight(0xffe1ad, 1.7);
  sun.position.set(-4, 6, 4);
  sun.castShadow = !lowDetail;
  scene.add(sun);

  // Cozy bakery room shell
  const floorTex = createWoodTexture('#b58559', '#7d5634', 8);
  floorTex.repeat.set(3, 3);
  const wallMat = new THREE.MeshStandardMaterial({
    map: createPlasterTexture(),
    color: 0xfbf0e0,
    roughness: 0.92,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#8a5e3c', '#5e3d24', 2),
    roughness: 0.82,
  });

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.24, 11),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.84 })
  );
  floor.position.y = -0.12;
  floor.receiveShadow = true;
  scene.add(floor);

  // Enclosed cozy bakery walls so no background seam ever shows
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 0.34), wallMat);
  backWall.position.set(0, 3, -3.6);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.34, 6, 11), wallMat);
  leftWall.position.set(-6.8, 3, 1.8);
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.34, 6, 11), wallMat);
  rightWall.position.set(6.8, 3, 1.8);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  // Warm cream & pastel-blush wainscot paneling along the lower back wall
  const wainscotMat = new THREE.MeshStandardMaterial({ color: 0xf4dfd8, roughness: 0.88 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfff7ec, roughness: 0.72 });
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(13.8, 1.32, 0.08), wainscotMat);
  wainscot.position.set(0, 0.66, -3.4);
  wainscot.receiveShadow = true;
  scene.add(wainscot);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.1, 0.14), trimMat);
  rail.position.set(0, 1.34, -3.37);
  scene.add(rail);

  // Cute pastel triangle bunting above the shelf
  const flagColors = [0xf7b2c4, 0xffe4a1, 0xb8e0c6, 0xd4c2f2, 0xb4d7f2];
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.2, 3.62, -3.36),
    new THREE.Vector3(-0.35, 3.22, -3.36),
    new THREE.Vector3(3.4, 3.62, -3.36),
  ]);
  const cord = new THREE.Mesh(
    new THREE.TubeGeometry(cordCurve, 24, 0.015, 6, false),
    new THREE.MeshStandardMaterial({ color: 0xa6836a, roughness: 0.85 })
  );
  scene.add(cord);
  for (let i = 0; i < 11; i++) {
    const u = (i + 0.5) / 11;
    const pt = cordCurve.getPoint(u);
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.28, 3),
      new THREE.MeshStandardMaterial({ color: flagColors[i % flagColors.length], roughness: 0.78 })
    );
    flag.scale.z = 0.25;
    flag.rotation.z = Math.PI;
    flag.position.set(pt.x, pt.y - 0.13, pt.z);
    scene.add(flag);
  }

  // Raised back display shelf with cozy wooden brackets (keeps hero cupcake toppers clear!)
  const shelfY = 2.66;
  const shelfBoard = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.12, 0.92), woodMat);
  shelfBoard.position.set(-0.3, shelfY, -3.0);
  shelfBoard.castShadow = true;
  shelfBoard.receiveShadow = true;
  scene.add(shelfBoard);

  for (const bx of [-2.15, -0.3, 1.55]) {
    const vBrk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), woodMat);
    vBrk.position.set(bx, shelfY - 0.22, -3.36);
    scene.add(vBrk);
    const dBrk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.62), woodMat);
    dBrk.position.set(bx, shelfY - 0.1, -3.08);
    scene.add(dBrk);
  }

  const shelfGroup = new THREE.Group();
  scene.add(shelfGroup);

  function rebuildShelf(items) {
    while (shelfGroup.children.length > 0) shelfGroup.remove(shelfGroup.children[0]);
    const list = items.slice(-6);
    list.forEach((cfg, idx) => {
      const mini = buildCupcakeMesh(cfg);
      mini.scale.setScalar(0.5);
      mini.position.set(-2.15 + idx * 0.74, shelfY + 0.06, -2.96);
      shelfGroup.add(mini);
    });
  }
  rebuildShelf(savedShelf);

  // Scalloped pastel cream porcelain cake stand in the center!
  const standMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.28 });
  const blushTrimMat = new THREE.MeshStandardMaterial({ color: 0xf4c4d4, roughness: 0.35 });

  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.86, 0.18, 28), standMat);
  standBase.position.set(0, 0.09, 0);
  standBase.castShadow = true;
  standBase.receiveShadow = true;
  scene.add(standBase);

  const standStem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.56, 24), standMat);
  standStem.position.set(0, 0.44, 0);
  standStem.castShadow = true;
  standStem.receiveShadow = true;
  scene.add(standStem);

  const standRing = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.055, 10, 24), blushTrimMat);
  standRing.rotation.x = Math.PI / 2;
  standRing.position.set(0, 0.48, 0);
  scene.add(standRing);

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.02, 0.14, 32), standMat);
  plate.position.set(0, 0.78, 0);
  plate.castShadow = true;
  plate.receiveShadow = true;
  scene.add(plate);

  // Delicate scalloped pearls along the cake stand rim
  const scallopGeo = new THREE.SphereGeometry(0.085, 8, 8);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const sc = new THREE.Mesh(scallopGeo, blushTrimMat);
    sc.scale.set(1, 0.68, 1);
    sc.position.set(Math.cos(a) * 1.13, 0.82, Math.sin(a) * 1.13);
    scene.add(sc);
  }

  // Live Hero Cupcake resting nicely on the porcelain cake stand
  let cupcakeGroup = new THREE.Group();
  cupcakeGroup.position.set(0, 0.85, 0);
  cupcakeGroup.scale.setScalar(1.24);
  scene.add(cupcakeGroup);

  function setCupcakeConfig(cfg) {
    while (cupcakeGroup.children.length > 0) cupcakeGroup.remove(cupcakeGroup.children[0]);
    cupcakeGroup.add(buildCupcakeMesh(cfg));
  }
  setCupcakeConfig(initialConfig);

  // Your spec-free pink cat watching the cupcakes happily on the left!
  const myCat = createPlayerPinkCat();
  myCat.setHaloVisible(false);
  myCat.group.position.set(-2.05, 0.02, 0.45);
  myCat.group.rotation.y = 0.72;
  myCat.group.scale.setScalar(1.16);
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
      cupcakeGroup.rotation.y = simTime * 0.42;
      myCat.animate(simTime, false, false);
    }
    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }
  tick();

  return {
    setCupcakeConfig,
    setShelfItems: rebuildShelf,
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
