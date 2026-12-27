/**
 * Town Square & valley layout builders for Purrfect City:
 * - Wide rolling meadow valley (with subtle stream bed dip)
 * - Circular cobblestone town square plaza
 * - Tiered stone Fish Fountain with leaping fish statue & arching water jets
 * - Winding translucent stream ribbon with river pebbles & reeds
 * - Two arched cobblestone footbridges with stone balustrades
 * - Winding cobblestone & paw-print paths
 * - Wooden park benches & neighbourhood signposts
 * - Shared geometry/material caching so laptop performance stays snappy!
 */

import * as THREE from 'three';
import {
  BASE_NEIGHBOURHOOD_PADS,
  PLAZA_RADIUS,
  getBridgeSpecs,
  getPathCurves,
  getStreamCurve,
  getStreamDistanceSq,
} from './cityLayout.js';
import {
  createCobblestoneTextures,
  createFishScaleTextures,
  createGlowTexture,
  createGrassTexture,
  createPlasterTexture,
  createStripedAwningTexture,
  createWoodTexture,
  createYarnTexture,
} from './textures.js';

let cached = null;
function getTownResources() {
  if (!cached) {
    const grassTex = createGrassTexture();
    grassTex.repeat.set(18, 18);

    const plazaCobble = createCobblestoneTextures(4.6, 4.6);
    const pathCobble = createCobblestoneTextures(1.2, 6);
    const bridgeCobble = createCobblestoneTextures(1.5, 2.6);
    const woodTex = createWoodTexture('#9c6e49', '#6c462d', 3);

    cached = {
      grassMat: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94 }),
      plazaMat: new THREE.MeshStandardMaterial({
        map: plazaCobble.map,
        bumpMap: plazaCobble.bumpMap,
        bumpScale: 0.06,
        roughness: 0.88,
      }),
      pathMat: new THREE.MeshStandardMaterial({
        map: pathCobble.map,
        bumpMap: pathCobble.bumpMap,
        bumpScale: 0.04,
        roughness: 0.9,
      }),
      bridgeDeckMat: new THREE.MeshStandardMaterial({
        map: bridgeCobble.map,
        bumpMap: bridgeCobble.bumpMap,
        bumpScale: 0.05,
        roughness: 0.88,
      }),
      stoneMat: new THREE.MeshStandardMaterial({ color: 0xcabaa5, roughness: 0.86 }),
      stoneDarkMat: new THREE.MeshStandardMaterial({ color: 0xa39382, roughness: 0.9 }),
      stoneTrimMat: new THREE.MeshStandardMaterial({ color: 0xddd0bd, roughness: 0.82 }),
      waterMat: new THREE.MeshStandardMaterial({
        color: 0x6eaec4,
        emissive: 0x2f6d82,
        emissiveIntensity: 0.18,
        roughness: 0.18,
        metalness: 0.12,
        transparent: true,
        opacity: 0.86,
      }),
      jetMat: new THREE.MeshStandardMaterial({
        color: 0xdff6ff,
        emissive: 0xb0e4f7,
        emissiveIntensity: 0.35,
        roughness: 0.15,
        transparent: true,
        opacity: 0.72,
      }),
      woodMat: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 }),
      ironMat: new THREE.MeshStandardMaterial({ color: 0x3b3539, roughness: 0.45, metalness: 0.55 }),
      pawStoneMat: new THREE.MeshStandardMaterial({ color: 0xd7c2a7, roughness: 0.88 }),
      pawIndentMat: new THREE.MeshStandardMaterial({ color: 0xb29a7f, roughness: 0.92 }),
      glowWarm: createGlowTexture('rgba(255, 224, 150, 0.95)', 'rgba(255, 178, 86, 0)'),
    };
  }
  return cached;
}

function enableShadows(root, { cast = true, receive = true } = {}) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = cast;
      obj.receiveShadow = receive;
    }
  });
  return root;
}

function tagInteractive(root, info) {
  root.userData.interactiveInfo = info;
  root.traverse((obj) => {
    obj.userData.interactiveRoot = root;
    obj.userData.interactiveInfo = info;
  });
  return root;
}

/**
 * Wide rolling meadow valley terrain with a gently carved bed for the stream
 * and flat clearings under the town square & neighbourhood pads.
 */
export function createTownValley({ lowDetail = false } = {}) {
  const res = getTownResources();
  const segs = lowDetail ? 42 : 76;
  const geo = new THREE.PlaneGeometry(170, 170, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);

    // Gentle carved stream bed
    const dStream = Math.sqrt(getStreamDistanceSq(x, z, 28));
    let streamDip = 0;
    if (dStream < 3.4) {
      const t = 1 - dStream / 3.4;
      streamDip = -0.58 * t * t;
    }

    // Flat village basin inside r=18, gentle sunlit rolling hills outside (lower so sky shines!)
    let hillY = 0;
    if (dist > 19.0) {
      const hf = Math.min(1, (dist - 19.0) / 26);
      hillY =
        (Math.sin(x * 0.055) * Math.cos(z * 0.05) * 2.4 +
          Math.sin((x + z) * 0.036) * 1.5 +
          Math.max(0, -z - 24) * 0.045) *
        hf;
    }

    pos.setY(i, hillY + streamDip - 0.05);
  }
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, res.grassMat);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Circular cobblestone Town Square with stone kerb rim & radial stone accents.
 */
export function createTownSquarePlaza() {
  const res = getTownResources();
  const group = new THREE.Group();

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(PLAZA_RADIUS, PLAZA_RADIUS + 0.18, 0.14, 40),
    res.plazaMat
  );
  disc.position.y = 0.02;
  disc.receiveShadow = true;
  group.add(disc);

  // Warm stone kerb border ring
  const kerb = new THREE.Mesh(
    new THREE.TorusGeometry(PLAZA_RADIUS + 0.02, 0.16, 10, 44),
    res.stoneTrimMat
  );
  kerb.rotation.x = Math.PI / 2;
  kerb.position.y = 0.06;
  kerb.receiveShadow = true;
  group.add(kerb);

  // Inner accent stone ring framing the fountain
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.72, 0.1, 8, 36),
    res.stoneMat
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.085;
  innerRing.receiveShadow = true;
  group.add(innerRing);

  return group;
}

/**
 * Centerpiece Fish Fountain with tiered stone basin, sculpted leaping stone fish,
 * shimmering water, and four delicate arching water jets.
 */
export function createFishFountain() {
  const res = getTownResources();
  const group = new THREE.Group();

  // Outer carved basin base
  const baseStep = new THREE.Mesh(
    new THREE.CylinderGeometry(2.25, 2.38, 0.18, 24),
    res.stoneDarkMat
  );
  baseStep.position.y = 0.12;
  group.add(baseStep);

  // Basin outer wall ring
  const basinWall = new THREE.Mesh(
    new THREE.TorusGeometry(1.96, 0.22, 12, 28),
    res.stoneTrimMat
  );
  basinWall.rotation.x = Math.PI / 2;
  basinWall.position.y = 0.44;
  group.add(basinWall);

  // Solid cylinder wall below rim
  const basinFill = new THREE.Mesh(
    new THREE.CylinderGeometry(2.04, 2.1, 0.4, 24),
    res.stoneMat
  );
  basinFill.position.y = 0.28;
  group.add(basinFill);

  // Lower shimmering water pool
  const poolWater = new THREE.Mesh(
    new THREE.CylinderGeometry(1.82, 1.82, 0.08, 24),
    res.waterMat
  );
  poolWater.position.y = 0.46;
  group.add(poolWater);

  // Center stone pedestal
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.48, 0.92, 16),
    res.stoneDarkMat
  );
  pedestal.position.y = 0.9;
  group.add(pedestal);

  // Upper scalloped bowl
  const upperBowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 22, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45),
    res.stoneTrimMat
  );
  upperBowl.scale.y = 0.62;
  upperBowl.position.y = 1.66;
  group.add(upperBowl);

  const upperRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.93, 0.085, 10, 24),
    res.stoneTrimMat
  );
  upperRim.rotation.x = Math.PI / 2;
  upperRim.position.y = 1.56;
  group.add(upperRim);

  const upperWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.84, 0.06, 20),
    res.waterMat
  );
  upperWater.position.y = 1.52;
  group.add(upperWater);

  // --- Realistic sculpted stone KOI/FISH statue with scales, curved body & fanned fins ---
  const scaleTex = createFishScaleTextures();
  const fishScaleMat = new THREE.MeshStandardMaterial({
    map: scaleTex.map,
    bumpMap: scaleTex.bumpMap,
    bumpScale: 0.08,
    color: 0xdccfc0,
    roughness: 0.62,
    metalness: 0.08,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: 0xbcb0a0,
    roughness: 0.72,
    metalness: 0.06,
  });

  const fish = new THREE.Group();
  fish.position.set(0, 1.56, 0);

  // Tapered S-curved body built from smooth overlapping loft segments!
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.28, 0.06, 0.0),   // tail base
    new THREE.Vector3(0.26, 0.42, 0.0),   // lower curve
    new THREE.Vector3(0.06, 0.82, 0.0),   // plump belly peak
    new THREE.Vector3(-0.22, 1.18, 0.0),  // graceful shoulder
    new THREE.Vector3(-0.46, 1.38, 0.0),  // snout leaping upward
  ]);
  const segCount = 14;
  for (let i = 0; i < segCount; i++) {
    const t = i / (segCount - 1);
    const p = spine.getPoint(t);
    const tan = spine.getTangent(t);
    // Natural tapered koi profile: slender at tail, plump at mid-belly, rounded at head
    const profileR =
      t < 0.55
        ? 0.14 + Math.sin((t / 0.55) * Math.PI * 0.5) * 0.24
        : 0.38 - ((t - 0.55) / 0.45) * 0.18;
    const seg = new THREE.Mesh(new THREE.SphereGeometry(profileR, 14, 10), fishScaleMat);
    seg.scale.set(1.08, 1.0, 0.72);
    seg.position.copy(p);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
    fish.add(seg);
  }

  // Gill plate collars behind head
  const gillRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 16, Math.PI * 1.1), res.stoneDarkMat);
  gillRing.position.set(-0.28, 1.24, 0);
  gillRing.rotation.set(0.35, Math.PI / 2, 0.9);
  fish.add(gillRing);

  // Expressive carved eyes + rounded lips spouting water!
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), res.stoneDarkMat);
    eye.position.set(-0.42, 1.4, side * 0.14);
    fish.add(eye);
  }
  const spoutLips = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.028, 8, 14), finMat);
  spoutLips.position.set(-0.56, 1.44, 0);
  spoutLips.rotation.set(0.55, Math.PI / 2, 0);
  fish.add(spoutLips);

  // Flowing sculpted dorsal fin sweeping down the arched back
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.quadraticCurveTo(0.28, 0.18, 0.42, 0.0);
  dorsalShape.quadraticCurveTo(0.52, -0.32, 0.36, -0.68);
  dorsalShape.quadraticCurveTo(0.18, -0.52, 0, -0.55);
  dorsalShape.closePath();
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
  dorsalGeo.translate(0, 0, -0.03);
  const dorsal = new THREE.Mesh(dorsalGeo, finMat);
  dorsal.position.set(0.18, 1.05, 0);
  dorsal.rotation.z = -0.32;
  fish.add(dorsal);

  // Delicate flared pectoral side fins
  for (const side of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.44, 5), finMat);
    pec.scale.set(1.0, 1.0, 0.24);
    pec.position.set(-0.08, 0.94, side * 0.26);
    pec.rotation.set(side * 1.15, side * 0.2, 0.45);
    fish.add(pec);
  }

  // Flowing forked koi tail fin fanning gracefully over the basin
  for (const [tilt, len] of [[-0.56, 0.62], [0.0, 0.44], [0.46, 0.58]]) {
    const fluke = new THREE.Mesh(new THREE.ConeGeometry(0.22, len, 5), finMat);
    fluke.scale.set(1.05, 1.0, 0.22);
    fluke.position.set(0.32 + Math.sin(tilt) * 0.18, 0.08 - Math.abs(tilt) * 0.04, 0);
    fluke.rotation.z = Math.PI + tilt * 0.85;
    fish.add(fluke);
  }

  group.add(fish);

  // --- Graceful arching flowing water jets from mouth & scalloped bowl ---
  const jets = [];
  for (const sideSpread of [-0.08, 0, 0.08]) {
    const mouthJetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.6, 1.46 + 1.56, 0),
      new THREE.Vector3(-0.98, 3.55, sideSpread * 1.2),
      new THREE.Vector3(-1.25, 2.75, sideSpread * 2.2),
      new THREE.Vector3(-1.05, 1.52, sideSpread * 2.5),
    ]);
    const mouthJet = new THREE.Mesh(
      new THREE.TubeGeometry(mouthJetCurve, 20, sideSpread === 0 ? 0.062 : 0.036, 8, false),
      res.jetMat
    );
    group.add(mouthJet);
    jets.push(mouthJet);
  }

  // Four cascading arcs spilling from the upper bowl into the lower pool
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const arc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dx * 0.88, 1.54, dz * 0.88),
      new THREE.Vector3(dx * 1.25, 1.48, dz * 1.25),
      new THREE.Vector3(dx * 1.5, 1.0, dz * 1.5),
      new THREE.Vector3(dx * 1.56, 0.48, dz * 1.56),
    ]);
    const jetMesh = new THREE.Mesh(
      new THREE.TubeGeometry(arc, 14, 0.042, 8, false),
      res.jetMat
    );
    group.add(jetMesh);
    jets.push(jetMesh);
  }

  // Subtle foaming splash rings on lower pool
  const splashRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.52, 0.05, 6, 28),
    res.jetMat
  );
  splashRing.rotation.x = Math.PI / 2;
  splashRing.position.y = 0.5;
  group.add(splashRing);

  enableShadows(group);
  tagInteractive(group, {
    id: 'town-square',
    kind: 'landmark',
    title: 'Fish Fountain Square',
    badge: 'Town Square',
    description: 'The sunny heart of Purrfect City! Winding cobblestone paths lead from here to every subject neighbourhood.',
  });

  return { group, waterMesh: poolWater, upperWater, jets, splashRing };
}

/**
 * Winding blue-teal stream ribbon + sandy bank border + mossy pebbles (always visible above terrain!).
 */
function buildStreamRibbon(curve, segments, baseHalfWidth, yHeight, uvScale = 8) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const perp = new THREE.Vector3(-tan.z, 0, tan.x);
    const w = baseHalfWidth + Math.sin(t * Math.PI * 5) * 0.24;
    const left = p.clone().addScaledVector(perp, w);
    const right = p.clone().addScaledVector(perp, -w);
    positions.push(left.x, yHeight, left.z, right.x, yHeight, right.z);
    uvs.push(0, t * uvScale, 1, t * uvScale);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createStream({ lowDetail = false } = {}) {
  const res = getTownResources();
  const group = new THREE.Group();
  const curve = getStreamCurve();

  const segments = lowDetail ? 44 : 84;
  const halfWidth = 1.9;

  // Sandy mossy bank apron slightly wider than the water
  const bankMat = new THREE.MeshStandardMaterial({ color: 0xc8b99c, roughness: 0.94 });
  const bank = new THREE.Mesh(
    buildStreamRibbon(curve, segments, halfWidth + 0.42, 0.005, 10),
    bankMat
  );
  bank.receiveShadow = true;
  group.add(bank);

  // Shimmering blue-teal water ribbon sitting cleanly on top
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x5ca9c4,
    emissive: 0x26657d,
    emissiveIntensity: 0.22,
    roughness: 0.16,
    metalness: 0.14,
    transparent: true,
    opacity: 0.9,
  });
  const water = new THREE.Mesh(
    buildStreamRibbon(curve, segments, halfWidth, 0.035, 8),
    waterMat
  );
  water.receiveShadow = true;
  group.add(water);

  // Subtle white foam highlight streaks along the center
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xe6f8ff,
    transparent: true,
    opacity: 0.35,
  });
  const foam = new THREE.Mesh(
    buildStreamRibbon(curve, segments, 0.42, 0.045, 6),
    foamMat
  );
  group.add(foam);

  // Smooth bank pebbles & little reed tufts
  const pebbleGeo = new THREE.SphereGeometry(0.24, 8, 6);
  const pebbleMat = res.stoneMat;
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x628c4e, roughness: 0.9 });
  const count = lowDetail ? 16 : 36;
  for (let i = 0; i < count; i++) {
    const t = 0.2 + (i / count) * 0.6;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const perp = new THREE.Vector3(-tan.z, 0, tan.x);
    const side = i % 2 === 0 ? 1 : -1;
    const offset = side * (halfWidth + 0.3 + (i % 3) * 0.16);

    const pebble = new THREE.Mesh(pebbleGeo, pebbleMat);
    pebble.scale.set(1.25, 0.48, 0.92);
    pebble.position.set(p.x + perp.x * offset, 0.03, p.z + perp.z * offset);
    pebble.receiveShadow = true;
    group.add(pebble);

    if (!lowDetail && i % 4 === 0) {
      for (const tilt of [-0.14, 0.1]) {
        const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.78, 5), reedMat);
        reed.position.set(p.x + perp.x * (offset + side * 0.22), 0.32, p.z + perp.z * (offset + side * 0.22));
        reed.rotation.z = tilt;
        group.add(reed);
      }
    }
  }

  return { group, water };
}

/**
 * Arched cobblestone footbridge with curved stone parapet walls & corner cap posts.
 */
export function createStoneBridge() {
  const res = getTownResources();
  const group = new THREE.Group();

  const span = 5.4;
  const width = 2.4;
  const archHeight = 0.85;

  // Curved bridge deck built from plank slices
  const slices = 11;
  for (let i = 0; i < slices; i++) {
    const f = i / (slices - 1);
    const x = -span / 2 + f * span;
    const archY = Math.sin(f * Math.PI) * archHeight;
    const slope = (Math.cos(f * Math.PI) * Math.PI * archHeight) / span;

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(span / slices + 0.12, 0.24, width),
      res.bridgeDeckMat
    );
    slab.position.set(x, archY + 0.02, 0);
    slab.rotation.z = Math.atan(slope);
    group.add(slab);
  }

  // Curved stone parapet rails along both sides
  for (const side of [-1, 1]) {
    const pz = side * (width / 2 - 0.12);
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-span / 2, 0.56, pz),
      new THREE.Vector3(-span / 4, archHeight * 0.72 + 0.56, pz),
      new THREE.Vector3(0, archHeight + 0.56, pz),
      new THREE.Vector3(span / 4, archHeight * 0.72 + 0.56, pz),
      new THREE.Vector3(span / 2, 0.56, pz),
    ]);
    const parapet = new THREE.Mesh(
      new THREE.TubeGeometry(railCurve, 18, 0.18, 8, false),
      res.stoneTrimMat
    );
    group.add(parapet);

    // Lower stone wall skirting
    for (let i = 1; i < slices - 1; i++) {
      const f = i / (slices - 1);
      const x = -span / 2 + f * span;
      const archY = Math.sin(f * Math.PI) * archHeight;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.56, 0.26), res.stoneMat);
      wall.position.set(x, archY + 0.3, pz);
      group.add(wall);
    }

    // Corner cap posts
    for (const endX of [-span / 2, span / 2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.88, 0.42), res.stoneDarkMat);
      post.position.set(endX, 0.42, pz);
      group.add(post);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.52), res.stoneTrimMat);
      cap.position.set(endX, 0.9, pz);
      group.add(cap);
    }
  }

  return enableShadows(group);
}

/**
 * Charming wooden & wrought-iron park bench facing local +Z.
 */
export function createParkBench() {
  const res = getTownResources();
  const group = new THREE.Group();

  // Seat slats
  for (const zOff of [-0.14, 0.08, 0.28]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 0.16), res.woodMat);
    slat.position.set(0, 0.44, zOff);
    group.add(slat);
  }
  // Backrest slats
  for (const yOff of [0.7, 0.9]) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 0.06), res.woodMat);
    back.position.set(0, yOff, -0.26);
    back.rotation.x = -0.18;
    group.add(back);
  }
  // Iron side legs
  for (const xOff of [-0.68, 0.68]) {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.08), res.ironMat);
    legF.position.set(xOff, 0.22, 0.24);
    group.add(legF);

    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.94, 0.08), res.ironMat);
    legB.position.set(xOff, 0.47, -0.24);
    legB.rotation.x = -0.1;
    group.add(legB);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.54), res.ironMat);
    arm.position.set(xOff, 0.62, 0.02);
    group.add(arm);
  }
  return enableShadows(group);
}

/**
 * Stepping-stone cobblestone path with occasional carved paw-print stones!
 */
export function createWindingPaths({ lowDetail = false } = {}) {
  const res = getTownResources();
  const group = new THREE.Group();
  const curves = getPathCurves();

  const stoneGeo = new THREE.CylinderGeometry(0.56, 0.62, 0.09, 12);
  const padGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.025, 10);
  const toeGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.025, 8);

  curves.forEach((curve, ci) => {
    const len = curve.getLength();
    const steps = Math.max(4, Math.floor(len / 1.15));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = curve.getPoint(t);
      // Skip directly inside the bridge span so bridge deck stays clean
      let onBridge = false;
      for (const b of getBridgeSpecs()) {
        if (p.distanceTo(b.pos) < 2.4) onBridge = true;
      }
      if (onBridge) continue;

      const tan = curve.getTangent(t);
      const stone = new THREE.Group();
      const base = new THREE.Mesh(stoneGeo, res.pawStoneMat);
      base.scale.set(1.12, 1, 0.92);
      base.position.y = 0.025;
      base.receiveShadow = true;
      stone.add(base);

      if (!lowDetail && (i + ci) % 3 === 0) {
        const pad = new THREE.Mesh(padGeo, res.pawIndentMat);
        pad.position.set(0, 0.072, 0.08);
        stone.add(pad);
        for (const [tx, tz] of [[-0.16, -0.11], [0, -0.18], [0.16, -0.11]]) {
          const toe = new THREE.Mesh(toeGeo, res.pawIndentMat);
          toe.position.set(tx, 0.072, tz);
          stone.add(toe);
        }
      }

      stone.position.set(p.x, 0, p.z);
      stone.rotation.y = Math.atan2(tan.x, tan.z);
      group.add(stone);
    }
  });

  return group;
}

/**
 * Create a crisp wooden signboard CanvasTexture with the neighbourhood name.
 */
function createSignTextTexture(label) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff5e4';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#9c6e49';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#4b382e';
  ctx.font = 'bold 24px Fredoka, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(label || '').slice(0, 18), 128, 33);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Reserved scenic neighbourhood pad (in Step 2 real cottages & cats spawn right on top!).
 */
export function createNeighbourhoodPad(pad, index) {
  const res = getTownResources();
  const group = new THREE.Group();
  group.position.set(pad.x, 0, pad.z);
  group.rotation.y = pad.rotY;

  const apronColours = [0xdfd2be, 0xe8d2c0, 0xd4dfcc, 0xd2dbe6, 0xeadec0, 0xe6d0dc];
  const padMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 4.0, 0.1, 24),
    new THREE.MeshStandardMaterial({ color: apronColours[index % apronColours.length], roughness: 0.9 })
  );
  padMesh.position.y = 0.015;
  padMesh.receiveShadow = true;
  group.add(padMesh);

  // Subtle stone rim
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(3.82, 0.1, 8, 30),
    res.stoneTrimMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.04;
  rim.receiveShadow = true;
  group.add(rim);

  // Wooden signpost shifted RIGHT of the doorway, post ends BELOW board so text is NEVER crossed from front OR back!
  const sign = new THREE.Group();
  sign.position.set(2.05, 0, 2.62);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.9, 8), res.woodMat);
  post.position.set(0, 0.45, 0);
  sign.add(post);

  const board = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.56, 0.1), res.woodMat);
  board.position.set(0, 1.14, 0);
  sign.add(board);

  const labelMat = new THREE.MeshStandardMaterial({
    map: createSignTextTexture(pad.label),
    roughness: 0.85,
  });
  const tagFront = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.46), labelMat);
  tagFront.position.set(0, 1.14, 0.056);
  sign.add(tagFront);
  const tagBack = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.46), labelMat);
  tagBack.position.set(0, 1.14, -0.056);
  tagBack.rotation.y = Math.PI;
  sign.add(tagBack);

  enableShadows(sign);
  group.add(sign);

  tagInteractive(group, {
    id: pad.id,
    kind: 'pad',
    title: pad.label,
    badge: 'Neighbourhood Lot',
    description: 'Reserved meadow plot! In Step 2, your real saved subjects, resident cats, cushions, boxes, and cat-ear cottages will appear right here.',
  });

  return group;
}

export function getAllBasePads() {
  return BASE_NEIGHBOURHOOD_PADS;
}

/**
 * Small charming storybook shop (Cat Café, Fish Bakery, Yarn Store, Bookshop)
 * with cream plaster walls, striped fabric awning, painted signboard, glowing window & timber trim!
 */
export function createStorybookShop({
  name = 'Cat Café',
  roofHex = 0x7d8ea3,
  awningHex = '#d97c7c',
  trimHex = 0x6b4b38,
  accentProp = 'cafe',
} = {}) {
  const res = getTownResources();
  const group = new THREE.Group();

  const plasterMat = new THREE.MeshStandardMaterial({ map: createPlasterTexture(), roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.78 });
  const beamMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.85 });
  const awningMat = new THREE.MeshStandardMaterial({
    map: createStripedAwningTexture(awningHex, '#fff6e8'),
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffeba8,
    emissive: 0xffbe59,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });

  // Stone base pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.22, 2.05), res.stoneMat);
  pad.position.y = 0.11;
  group.add(pad);

  // Cream plaster shop body
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.78, 1.85), plasterMat);
  body.position.y = 1.11;
  group.add(body);

  // Corner timber posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.84, 0.14), beamMat);
      p.position.set(sx * 1.21, 1.11, sz * 0.91);
      group.add(p);
    }
  }

  // Pitched cozy roof
  const roofG = new THREE.Group();
  roofG.position.y = 2.0;
  const slopeGeo = new THREE.BoxGeometry(2.75, 0.18, 1.32);
  const rFront = new THREE.Mesh(slopeGeo, roofMat);
  rFront.position.set(0, 0.42, 0.48);
  rFront.rotation.x = 0.56;
  roofG.add(rFront);
  const rBack = new THREE.Mesh(slopeGeo, roofMat);
  rBack.position.set(0, 0.42, -0.48);
  rBack.rotation.x = -0.56;
  roofG.add(rBack);
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 10), roofMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.y = 0.78;
  roofG.add(ridge);
  // Gable filler triangles
  const gableS = new THREE.Shape();
  gableS.moveTo(-0.92, 0);
  gableS.lineTo(0.92, 0);
  gableS.lineTo(0, 0.78);
  gableS.closePath();
  const gableG = new THREE.ExtrudeGeometry(gableS, { depth: 2.42, bevelEnabled: false });
  gableG.translate(0, 0, -1.21);
  gableG.rotateY(Math.PI / 2);
  roofG.add(new THREE.Mesh(gableG, plasterMat));
  group.add(roofG);

  // Cute HINGED wooden door (swings outward!) + warm golden glowing interior foyer!
  const foyer = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 1.16, 0.04),
    new THREE.MeshStandardMaterial({
      color: 0xffd58a,
      emissive: 0xffb14a,
      emissiveIntensity: 0.72,
      roughness: 0.9,
    })
  );
  foyer.position.set(-0.62, 0.8, 0.91);
  group.add(foyer);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.9, 0.8, 0.95);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.18, 0.08), res.woodMat);
  door.position.set(0.28, 0, 0);
  doorPivot.add(door);
  const doorKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xe6c166, roughness: 0.35, metalness: 0.5 })
  );
  doorKnob.position.set(0.46, -0.04, 0.055);
  doorPivot.add(doorKnob);
  group.add(doorPivot);

  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.86, 0.09), beamMat);
  winFrame.position.set(0.45, 1.0, 0.93);
  group.add(winFrame);
  const winPane = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.7, 0.06), winGlowMat);
  winPane.position.set(0.45, 1.0, 0.96);
  group.add(winPane);

  // Striped fabric awning jutting out over the shopfront!
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.08, 0.86), awningMat);
  awning.position.set(0, 1.56, 1.24);
  awning.rotation.x = 0.36;
  group.add(awning);

  // Painted shop sign perched prominently above the awning
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.42, 0.09), beamMat);
  signBoard.position.set(0, 1.9, 1.04);
  group.add(signBoard);
  const signMat = new THREE.MeshStandardMaterial({ map: createSignTextTexture(name), roughness: 0.85 });
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.34), signMat);
  signFace.position.set(0, 1.9, 1.095);
  group.add(signFace);

  // Charming micro sidewalk prop matching the shop theme
  if (accentProp === 'cafe') {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12), res.stoneTrimMat);
    tbl.position.set(0.75, 0.62, 1.48);
    group.add(tbl);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 8), res.ironMat);
    pole.position.set(0.75, 0.3, 1.48);
    group.add(pole);
  } else if (accentProp === 'yarn') {
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 10),
      new THREE.MeshStandardMaterial({ map: createYarnTexture('#e086a3', '#b85c79', '#f6bacd'), roughness: 0.9 })
    );
    ball.position.set(0.82, 0.28, 1.42);
    group.add(ball);
  } else if (accentProp === 'books') {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.36), res.woodMat);
    crate.position.set(0.76, 0.22, 1.38);
    group.add(crate);
  } else if (accentProp === 'bakery') {
    const breadBox = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.28, 0.38), res.woodMat);
    breadBox.position.set(0.76, 0.2, 1.38);
    group.add(breadBox);
    const loaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2a866, roughness: 0.85 })
    );
    loaf.scale.set(1.3, 0.72, 0.9);
    loaf.position.set(0.76, 0.38, 1.38);
    group.add(loaf);
  }

  enableShadows(group);
  const shopId = `shop:${name.toLowerCase().replace(/\s+/g, '-')}`;
  tagInteractive(group, {
    id: shopId,
    kind: 'shop',
    shopKey: accentProp,
    title: name,
    badge: 'Village Shop',
    description:
      accentProp === 'cafe'
        ? 'Warm lattes, paw-print foam art, and sunny window naps!'
        : accentProp === 'bakery'
          ? 'Freshly baked fish-shaped pastries straight out of the oven!'
          : accentProp === 'yarn'
            ? 'Cozy spools of pastel wool for every studying cat!'
            : 'Tall oak shelves stuffed with cosy finals notes and storybooks.',
  });

  return {
    group,
    shopId,
    doorPivot,
    doorWorldOffset: new THREE.Vector3(-0.62, 0.85, 1.05),
  };
}

/**
 * Create a crisp floating badge CanvasTexture for the Post Office pending count.
 */
function createPendingBadgeTexture(count) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 80;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 80);
  const hasPending = count > 0;
  ctx.fillStyle = hasPending ? '#f28b78' : '#7ec28b';
  ctx.strokeStyle = '#4b382e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(14, 10, 228, 60, 30);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hasPending ? '#3d1912' : '#183b1f';
  ctx.font = 'bold 30px Fredoka, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(hasPending ? `${count} pending` : 'All clear!', 128, 42);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Cute Storybook Post Office with red mailbox, striped blue awning, painted sign,
 * floating live pending-count badge, and Cat Postman (Pip) with navy cap & mail satchel!
 */
export function createPostOffice({ pendingCount = 0, catBuilder } = {}) {
  const res = getTownResources();
  const group = new THREE.Group();

  const plasterMat = new THREE.MeshStandardMaterial({ map: createPlasterTexture(), roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5c7ea0, roughness: 0.78 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x5e473a, roughness: 0.85 });
  const awningMat = new THREE.MeshStandardMaterial({
    map: createStripedAwningTexture('#4f7aa3', '#fff6e8'),
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffeba8,
    emissive: 0xffbe59,
    emissiveIntensity: 0.78,
    roughness: 0.3,
  });

  // Stone foundation apron
  const pad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 2.5), res.stoneMat);
  pad.position.y = 0.11;
  group.add(pad);

  // Cream plaster building body
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.05, 2.15), plasterMat);
  body.position.y = 1.24;
  group.add(body);

  // Corner timber posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.1, 0.16), beamMat);
      p.position.set(sx * 1.4, 1.24, sz * 1.05);
      group.add(p);
    }
  }

  // Pitched slate-blue roof
  const roofG = new THREE.Group();
  roofG.position.y = 2.26;
  const slopeGeo = new THREE.BoxGeometry(3.2, 0.2, 1.5);
  const rFront = new THREE.Mesh(slopeGeo, roofMat);
  rFront.position.set(0, 0.48, 0.56);
  rFront.rotation.x = 0.56;
  roofG.add(rFront);
  const rBack = new THREE.Mesh(slopeGeo, roofMat);
  rBack.position.set(0, 0.48, -0.56);
  rBack.rotation.x = -0.56;
  roofG.add(rBack);
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.26, 10), roofMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.y = 0.88;
  roofG.add(ridge);

  const gableS = new THREE.Shape();
  gableS.moveTo(-1.08, 0);
  gableS.lineTo(1.08, 0);
  gableS.lineTo(0, 0.88);
  gableS.closePath();
  const gableG = new THREE.ExtrudeGeometry(gableS, { depth: 2.82, bevelEnabled: false });
  gableG.translate(0, 0, -1.41);
  gableG.rotateY(Math.PI / 2);
  roofG.add(new THREE.Mesh(gableG, plasterMat));
  group.add(roofG);

  // Cute wooden door + glowing postal window
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.32, 0.08), res.woodMat);
  door.position.set(-0.68, 0.88, 1.09);
  group.add(door);

  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.96, 0.1), beamMat);
  winFrame.position.set(0.54, 1.15, 1.08);
  group.add(winFrame);
  const winPane = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.78, 0.06), winGlowMat);
  winPane.position.set(0.54, 1.15, 1.11);
  group.add(winPane);

  // Blue & cream striped awning
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.08, 0.96), awningMat);
  awning.position.set(0, 1.72, 1.44);
  awning.rotation.x = 0.36;
  group.add(awning);

  // Painted "Post Office" signboard
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.46, 0.1), beamMat);
  signBoard.position.set(0, 2.08, 1.2);
  group.add(signBoard);
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.02, 0.36),
    new THREE.MeshStandardMaterial({ map: createSignTextTexture('Post Office'), roughness: 0.85 })
  );
  signFace.position.set(0, 2.08, 1.26);
  group.add(signFace);

  // Charming red mailbox beside the door
  const mailboxMat = new THREE.MeshStandardMaterial({ color: 0xcf564b, roughness: 0.45 });
  const mPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.82, 8), beamMat);
  mPost.position.set(-1.35, 0.41, 1.56);
  group.add(mPost);
  const mBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.56), mailboxMat);
  mBox.position.set(-1.35, 0.92, 1.56);
  group.add(mBox);
  const mTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, 0.56, 12, 1, false, 0, Math.PI),
    mailboxMat
  );
  mTop.rotation.x = Math.PI / 2;
  mTop.rotation.y = Math.PI / 2;
  mTop.position.set(-1.35, 1.06, 1.56);
  group.add(mTop);
  const mFlag = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.24, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xffe07d, roughness: 0.4 })
  );
  mFlag.position.set(-1.14, 1.12, 1.46);
  group.add(mFlag);

  // Cute Cat Postman (Pip) with navy postman cap & leather mail satchel!
  let postman = null;
  if (typeof catBuilder === 'function') {
    postman = catBuilder({
      name: 'Pip',
      profile: {
        name: 'Pip',
        breed: 'Post Cat',
        furBase: '#e8b97c',
        furStripe: '#b07b42',
        furLight: '#fae4c2',
        cream: 0xfff8eb,
        collar: 0x4f7aa3,
        earInner: 0xf2b5c4,
      },
    });
    // Tiny navy postman cap on Pip's head
    const capMat = new THREE.MeshStandardMaterial({ color: 0x3b5878, roughness: 0.6 });
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.12, 12), capMat);
    capTop.position.set(0, 0.92, 0.34);
    postman.group.add(capTop);
    const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 12, 1, false, 0, Math.PI), capMat);
    capBrim.position.set(0, 0.87, 0.42);
    capBrim.rotation.y = -Math.PI / 2;
    postman.group.add(capBrim);
    const capBadge = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xffe07d, roughness: 0.3, metalness: 0.4 })
    );
    capBadge.position.set(0, 0.93, 0.56);
    postman.group.add(capBadge);

    // Tiny leather mail satchel on Pip's side
    const satchel = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.22, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x9b643b, roughness: 0.78 })
    );
    satchel.position.set(0.26, 0.35, 0.04);
    postman.group.add(satchel);

    postman.group.position.set(0.68, 0.02, 1.92);
    postman.group.rotation.y = -0.35;
    postman.group.scale.setScalar(1.08);
    group.add(postman.group);
  }

  // Floating pending-count badge sprite above the roof
  const badgeSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createPendingBadgeTexture(pendingCount),
      transparent: true,
      depthWrite: false,
    })
  );
  badgeSprite.position.set(0, 4.05, 0.6);
  badgeSprite.scale.set(2.45, 0.76, 1);
  group.add(badgeSprite);

  enableShadows(group);
  const info = {
    id: 'post-office',
    kind: 'post-office',
    title: 'Post Office',
    badge: pendingCount > 0 ? `${pendingCount} pending` : 'All clear!',
    description: 'Click to open the checklist board for Tests & Pending work.',
  };
  tagInteractive(group, info);

  return {
    group,
    postman,
    badgeSprite,
    setPendingCount(count) {
      const mat = badgeSprite.material;
      if (mat.map) mat.map.dispose();
      mat.map = createPendingBadgeTexture(count);
      mat.needsUpdate = true;
    },
  };
}
