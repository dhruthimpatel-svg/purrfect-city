/**
 * Storybook Ghibli-inspired procedural Three.js builders for Purrfect City.
 * Uses CanvasTextures + layered individual terracotta roof tiles + timber beams
 * + cobblestone bases + warm lantern lights + four-legged tabby cat.
 */

import * as THREE from 'three';
import {
  createCobblestoneTextures,
  createGlowTexture,
  createGrassTexture,
  createPlasterTexture,
  createTabbyFurTexture,
  createWoodTexture,
  createYarnTexture,
} from './textures.js';

// Shared lazily created textures
let shared = null;
function getTextures() {
  if (!shared) {
    shared = {
      plaster: createPlasterTexture(),
      cobbleWall: createCobblestoneTextures(2.2, 0.7),
      cobblePath: createCobblestoneTextures(4, 4),
      woodDoor: createWoodTexture('#9b6b49', '#674129', 4),
      woodBeam: createWoodTexture('#6b4b38', '#4d3527', 0),
      woodFence: createWoodTexture('#b0825a', '#7c583b', 0),
      grass: createGrassTexture(),
      tabby: createTabbyFurTexture(),
      yarnPink: createYarnTexture('#d87b97', '#b35672', '#f2b1c4'),
      yarnBlue: createYarnTexture('#709bbd', '#4f7697', '#a6c9e3'),
      glowWarm: createGlowTexture('rgba(255, 224, 150, 0.95)', 'rgba(255, 178, 86, 0)'),
    };
  }
  return shared;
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
 * Golden-hour gradient sky dome (periwinkle blue -> warm apricot-gold horizon).
 */
export function createGoldenSkyDome() {
  const geo = new THREE.SphereGeometry(95, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x98bee8) },
      midColor: { value: new THREE.Color(0xdccae0) },
      horizonColor: { value: new THREE.Color(0xffd7a6) },
      groundColor: { value: new THREE.Color(0xc4d0a4) },
      sunDir: { value: new THREE.Vector3(-0.62, 0.24, -0.75).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 groundColor;
      uniform vec3 sunDir;
      varying vec3 vWorldDir;
      void main() {
        float h = vWorldDir.y;
        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.28, h);
          float t2 = smoothstep(0.24, 0.85, h);
          col = mix(horizonColor, midColor, t1);
          col = mix(col, topColor, t2);
        } else {
          col = mix(horizonColor, groundColor, smoothstep(0.0, -0.35, h));
        }
        float sunAmt = max(dot(vWorldDir, sunDir), 0.0);
        col += vec3(1.0, 0.88, 0.65) * pow(sunAmt, 14.0) * 0.35;
        col += vec3(1.0, 0.96, 0.85) * pow(sunAmt, 160.0) * 0.7;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Sunlit puffy cumulus cloud with warm peach-cream top and cool dusty-blue underside.
 */
export function createCumulusCloud({ scale = 1 } = {}) {
  const group = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({
    color: 0xffe8c9,
    emissive: 0xffd0a0,
    emissiveIntensity: 0.28,
    roughness: 0.95,
    fog: false,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xd9c8dc,
    emissive: 0xc2b2cb,
    emissiveIntensity: 0.16,
    roughness: 0.96,
    fog: false,
  });

  const puffs = [
    [0, 0.3, 0, 1.6, 1.05, 1.15, true],
    [-1.4, -0.05, 0.15, 1.2, 0.82, 0.95, true],
    [1.45, -0.02, -0.1, 1.25, 0.86, 0.98, true],
    [0.55, 0.85, 0.05, 1.05, 0.92, 0.95, true],
    [-0.62, 0.65, -0.1, 0.95, 0.82, 0.88, true],
    [-0.4, -0.45, 0.05, 1.45, 0.55, 1.0, false],
    [0.65, -0.42, 0.0, 1.4, 0.52, 0.98, false],
  ];
  for (const [x, y, z, sx, sy, sz, isTop] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), isTop ? topMat : bellyMat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    group.add(m);
  }
  group.scale.setScalar(scale);
  return group;
}

/**
 * Rolling sunlit meadow terrain with distant layered hills & winding cobblestone path.
 */
export function createStorybookValley() {
  const tex = getTextures();
  const group = new THREE.Group();

  // Rolling ground plane
  const terrainGeo = new THREE.PlaneGeometry(140, 140, 64, 64);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    if (dist > 7.5) {
      const hillFactor = Math.min(1, (dist - 7.5) / 14);
      const y =
        (Math.sin(x * 0.07) * Math.cos(z * 0.065) * 2.5 +
          Math.sin((x + z) * 0.045) * 1.7 +
          Math.max(0, -z - 12) * 0.065) *
        hillFactor;
      pos.setY(i, y - 0.1);
    } else {
      // Gentle rise behind cottage
      pos.setY(i, Math.max(0, -z - 3.5) * 0.06);
    }
  }
  terrainGeo.computeVertexNormals();

  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      map: tex.grass,
      roughness: 0.94,
      metalness: 0,
    })
  );
  terrain.receiveShadow = true;
  group.add(terrain);

  // Soft cobblestone courtyard apron in front of the cottage
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: tex.cobblePath.map,
    bumpMap: tex.cobblePath.bumpMap,
    bumpScale: 0.06,
    roughness: 0.88,
  });
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.35, 0.12, 32), cobbleMat);
  apron.position.set(0.35, -0.02, 1.35);
  apron.scale.set(1.22, 1, 0.78);
  apron.receiveShadow = true;
  group.add(apron);

  // Winding stone walkway + adorable paw-print stepping stones!
  const stepMat = new THREE.MeshStandardMaterial({
    color: 0xd5bfa3,
    roughness: 0.88,
  });
  const pawPadMat = new THREE.MeshStandardMaterial({
    color: 0xb79f84,
    roughness: 0.92,
  });
  const pawStones = [
    [-2.5, 3.6, 0.3],
    [-1.4, 3.1, 0.1],
    [-0.35, 2.75, -0.15],
    [0.7, 2.45, 0.2],
  ];
  for (const [px, pz, rot] of pawStones) {
    const stone = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.09, 18), stepMat);
    base.position.y = 0.04;
    base.receiveShadow = true;
    stone.add(base);

    // Carved paw print indent discs
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.025, 12), pawPadMat);
    pad.position.set(0, 0.088, 0.08);
    stone.add(pad);
    for (const [tx, tz] of [[-0.15, -0.1], [0, -0.16], [0.15, -0.1]]) {
      const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.025, 10), pawPadMat);
      toe.position.set(tx, 0.088, tz);
      stone.add(toe);
    }
    stone.position.set(px, 0, pz);
    stone.rotation.y = rot;
    group.add(stone);
  }

  return group;
}

/**
 * Lush warm olive/meadow storybook tree built from clustered foliage spheres.
 */
export function createStorybookTree({ scale = 1, hueVariant = 0 } = {}) {
  const tex = getTextures();
  const group = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({
    map: tex.woodBeam,
    roughness: 0.9,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 2.1, 10), trunkMat);
  trunk.position.y = 1.05;
  group.add(trunk);

  const leafPalettes = [
    [0x6f9454, 0x86ab5f, 0xa1c06a],
    [0x63894c, 0x7da157, 0x99b963],
    [0x769952, 0x8fb161, 0xb0c96f],
  ];
  const pal = leafPalettes[hueVariant % leafPalettes.length];
  const clusters = [
    [0, 2.6, 0, 1.15, pal[0]],
    [-0.78, 2.25, 0.32, 0.85, pal[0]],
    [0.82, 2.35, -0.25, 0.88, pal[1]],
    [0.15, 3.25, 0.12, 0.92, pal[2]],
    [-0.5, 2.95, -0.3, 0.78, pal[1]],
    [0.52, 2.85, 0.48, 0.72, pal[2]],
  ];
  for (const [x, y, z, r, c] of clusters) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(r, 14, 10),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 })
    );
    m.position.set(x, y, z);
    m.scale.set(1.06, 0.9, 1.02);
    group.add(m);
  }

  group.scale.setScalar(scale);
  return enableShadows(group);
}

/**
 * Tiny flower bush clump with tiny pastel blossoms.
 */
export function createFlowerBush({ scale = 1, blossomColor = 0xf2a7be } = {}) {
  const group = new THREE.Group();
  const leafColors = [0x5e8648, 0x769e56, 0x8fb364];
  const blobs = [
    [0, 0.36, 0, 0.5],
    [-0.36, 0.28, 0.18, 0.36],
    [0.36, 0.3, -0.14, 0.38],
    [0.05, 0.48, 0.24, 0.32],
  ];
  blobs.forEach(([x, y, z, r], i) => {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 10),
      new THREE.MeshStandardMaterial({ color: leafColors[i % leafColors.length], roughness: 0.9 })
    );
    b.scale.y = 0.82;
    b.position.set(x, y, z);
    group.add(b);
  });

  const flowerMat = new THREE.MeshStandardMaterial({ color: blossomColor, roughness: 0.7 });
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xffe07c, roughness: 0.6 });
  const spots = [
    [-0.22, 0.56, 0.34], [0.22, 0.52, 0.28], [0.02, 0.68, 0.24],
    [-0.4, 0.44, 0.3], [0.38, 0.48, 0.1], [0.16, 0.64, -0.2],
  ];
  for (const [fx, fy, fz] of spots) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), flowerMat);
    fl.position.set(fx, fy, fz);
    group.add(fl);
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), centerMat);
    c.position.set(fx, fy + 0.04, fz + 0.03);
    group.add(c);
  }

  group.scale.setScalar(scale);
  return enableShadows(group);
}

/**
 * Low wooden storybook picket fence section.
 */
export function createPicketFence(length = 4.2, posts = 7) {
  const tex = getTextures();
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: tex.woodFence, roughness: 0.86 });

  const spacing = length / (posts - 1);
  for (let i = 0; i < posts; i++) {
    const x = -length / 2 + i * spacing;
    const picket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.09), mat);
    picket.position.set(x, 0.39, 0);
    group.add(picket);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.18, 4), mat);
    tip.rotation.y = Math.PI / 4;
    tip.position.set(x, 0.87, 0);
    group.add(tip);
  }

  for (const ry of [0.28, 0.6]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(length + 0.15, 0.09, 0.07), mat);
    rail.position.set(0, ry, -0.05);
    group.add(rail);
  }

  return enableShadows(group);
}

/**
 * Vintage wrought-iron street lamp with warm glowing amber glass & real point light.
 */
export function createStreetLamp({ withLight = true } = {}) {
  const tex = getTextures();
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b3539, roughness: 0.45, metalness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffebaa,
    emissive: 0xffbe5c,
    emissiveIntensity: 1.6,
    roughness: 0.25,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.45, 10), ironMat);
  base.position.y = 0.225;
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.7, 10), ironMat);
  pole.position.y = 1.7;
  group.add(pole);

  // Decorative curved cross arm
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 8), ironMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(0.26, 2.98, 0);
  group.add(arm);

  // Hanging lantern head
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 6), ironMat);
  cap.position.set(0.52, 2.86, 0);
  group.add(cap);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.28, 6), glassMat);
  lantern.position.set(0.52, 2.66, 0);
  group.add(lantern);

  const bottom = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.1, 6), ironMat);
  bottom.rotation.x = Math.PI;
  bottom.position.set(0.52, 2.48, 0);
  group.add(bottom);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex.glowWarm, transparent: true, opacity: 0.72, depthWrite: false })
  );
  glow.position.set(0.52, 2.66, 0);
  glow.scale.set(1.5, 1.5, 1);
  group.add(glow);

  if (withLight) {
    const pt = new THREE.PointLight(0xffb866, 3.2, 7.5, 1.8);
    pt.position.set(0.52, 2.6, 0);
    group.add(pt);
  }

  return enableShadows(group);
}

/**
 * Cozy textured terracotta pot with little flower cluster.
 */
export function createFlowerPot({ flowerColor = 0xf2a8be } = {}) {
  const group = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc97b59, roughness: 0.8 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 12), potMat);
  pot.position.y = 0.17;
  group.add(pot);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 16), potMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.33;
  group.add(rim);

  const greens = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x6f9852, roughness: 0.88 })
  );
  greens.scale.y = 0.75;
  greens.position.y = 0.42;
  group.add(greens);

  const petalMat = new THREE.MeshStandardMaterial({ color: flowerColor, roughness: 0.7 });
  for (const [fx, fy, fz] of [[-0.08, 0.56, 0.08], [0.1, 0.54, 0.02], [0, 0.6, -0.06]]) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), petalMat);
    fl.position.set(fx, fy, fz);
    group.add(fl);
  }
  return enableShadows(group);
}

/**
 * Helper: window box overflowing with tiny storybook blossoms.
 */
function createWindowBox(width = 0.86) {
  const tex = getTextures();
  const box = new THREE.Group();
  const wood = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.18, 0.22),
    new THREE.MeshStandardMaterial({ map: tex.woodBeam, roughness: 0.88 })
  );
  box.add(wood);

  const bushMat = new THREE.MeshStandardMaterial({ color: 0x658f4c, roughness: 0.9 });
  const petalColors = [0xf29eb7, 0xfff0a0, 0xd4b6f0, 0xf7b98f];
  for (let i = 0; i < 6; i++) {
    const x = -width * 0.38 + (i / 5) * (width * 0.76);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), bushMat);
    leaf.position.set(x, 0.11, (i % 2) * 0.04);
    box.add(leaf);

    const petal = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 7, 6),
      new THREE.MeshStandardMaterial({ color: petalColors[i % petalColors.length], roughness: 0.7 })
    );
    petal.position.set(x + (i % 2 === 0 ? 0.02 : -0.02), 0.18, 0.06);
    box.add(petal);
  }
  return box;
}

/**
 * Helper: charming warm-glowing arched cottage window with wooden frame.
 */
function createCottageWindow({ width = 0.62, height = 0.78, withBox = true } = {}) {
  const tex = getTextures();
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ map: tex.woodBeam, roughness: 0.8 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffb84f,
    emissiveIntensity: 0.82,
    roughness: 0.35,
  });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, height + 0.14, 0.14), frameMat);
  g.add(frame);

  const pane = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.06), glowMat);
  pane.position.z = 0.06;
  g.add(pane);

  // Mullions
  const mV = new THREE.Mesh(new THREE.BoxGeometry(0.055, height + 0.02, 0.09), frameMat);
  mV.position.z = 0.07;
  g.add(mV);
  const mH = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, 0.055, 0.09), frameMat);
  mH.position.set(0, 0.04, 0.07);
  g.add(mH);

  if (withBox) {
    const wb = createWindowBox(width + 0.24);
    wb.position.set(0, -height / 2 - 0.1, 0.14);
    g.add(wb);
  }
  return g;
}

/**
 * Hero Storybook Cat-Ear Cottage (Done unit) matching the golden-hour reference!
 * Features:
 * - Cobblestone plinth base
 * - Cream stucco walls + dark-walnut half-timbered beams
 * - Hundreds of layered instanced terracotta roof tiles with warm colour variation
 * - Sculpted cat-ear dormers on the gable roof
 * - Iron fish weathervane on the ridge
 * - Arched wooden plank door with paw crest + curved terracotta door awning
 * - Glowing warm windows with flower boxes + round attic window
 * - Stone chimney + wall lantern with warm light glow
 */
export function createStorybookCatCottage({ info, roofStyle = null, lowDetail = false } = {}) {
  const tex = getTextures();
  const group = new THREE.Group();

  const tilePalette = roofStyle?.tilePalette || [0xc96543, 0xd87a4e, 0xbc563a, 0xe08d58, 0xc36a48, 0xd17148];
  const deckHex = roofStyle?.deckHex ?? 0xb05b3b;
  const ridgeHex = roofStyle?.ridgeHex ?? 0xb45337;
  const earOuterHex = roofStyle?.earOuterHex ?? 0xc96543;

  const plasterMat = new THREE.MeshStandardMaterial({ map: tex.plaster, roughness: 0.9 });
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: tex.cobbleWall.map,
    bumpMap: tex.cobbleWall.bumpMap,
    bumpScale: 0.07,
    roughness: 0.92,
  });
  const beamMat = new THREE.MeshStandardMaterial({ map: tex.woodBeam, roughness: 0.85 });
  const doorMat = new THREE.MeshStandardMaterial({
    map: tex.woodDoor,
    color: roofStyle?.doorHex ? new THREE.Color(roofStyle.doorHex) : 0xffffff,
    roughness: 0.8,
  });

  // Dimensions
  const W = 3.6;
  const D = 2.9;
  const plinthH = 0.62;
  const wallH = 2.05;

  // Cobblestone plinth foundation
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.22, plinthH, D + 0.22), cobbleMat);
  plinth.position.y = plinthH / 2;
  group.add(plinth);

  // Main cream stucco body
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, wallH, D), plasterMat);
  body.position.y = plinthH + wallH / 2;
  group.add(body);

  // Half-timbered corner & top/mid walnut beams
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, wallH + 0.06, 0.18), beamMat);
      post.position.set(sx * (W / 2 - 0.02), plinthH + wallH / 2, sz * (D / 2 - 0.02));
      group.add(post);
    }
  }
  // Horizontal beams front/back
  for (const sz of [-1, 1]) {
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, 0.16, 0.14), beamMat);
    topBeam.position.set(0, plinthH + wallH - 0.04, sz * (D / 2 + 0.01));
    group.add(topBeam);

    const midBeam = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.13, 0.12), beamMat);
    midBeam.position.set(0, plinthH + 0.06, sz * (D / 2 + 0.02));
    group.add(midBeam);
  }
  // Vertical accent timbers on front & back
  for (const x of [-0.55, 0.65]) {
    const vBeam = new THREE.Mesh(new THREE.BoxGeometry(0.13, wallH, 0.11), beamMat);
    vBeam.position.set(x, plinthH + wallH / 2, D / 2 + 0.02);
    group.add(vBeam);
  }

  // Front & back cream plaster gable triangles
  const gableH = 1.9;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-W / 2 - 0.06, 0);
  gableShape.lineTo(W / 2 + 0.06, 0);
  gableShape.lineTo(0, gableH);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: D, bevelEnabled: false });
  gableGeo.translate(0, 0, -D / 2);
  const gableMesh = new THREE.Mesh(gableGeo, plasterMat);
  gableMesh.position.y = plinthH + wallH - 0.02;
  group.add(gableMesh);

  // Timber diagonal rafters on the front gable facade
  const roofBaseY = plinthH + wallH - 0.02;
  const roofSlopeAngle = Math.atan2(gableH, W / 2);
  const slopeLen = Math.hypot(W / 2 + 0.42, gableH + 0.25);

  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.1, 0.18, 0.16), beamMat);
      rafter.position.set(
        sx * (W / 4 + 0.08),
        roofBaseY + gableH / 2 - 0.04,
        sz * (D / 2 + 0.04)
      );
      rafter.rotation.z = -sx * roofSlopeAngle;
      group.add(rafter);
    }
  }

  // --- Solid under-roof deck (prevents light leaks) ---
  const deckMat = new THREE.MeshStandardMaterial({ color: deckHex, roughness: 0.9 });
  const roofDepth = D + 0.68;
  for (const sx of [-1, 1]) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.18, 0.14, roofDepth), deckMat);
    deck.position.set(
      sx * (W / 4 + 0.12),
      roofBaseY + gableH / 2 - 0.02,
      0
    );
    deck.rotation.z = -sx * roofSlopeAngle;
    group.add(deck);
  }

  // --- Instanced Individual Roof Tiles (lighter count in Low-Detail mode) ---
  const tileGeo = new THREE.BoxGeometry(lowDetail ? 0.56 : 0.42, 0.09, lowDetail ? 0.48 : 0.34);
  const rows = lowDetail ? 5 : 7;
  const cols = lowDetail ? 6 : 10;
  const totalTiles = rows * cols * 2;
  const tileMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
  const instTiles = new THREE.InstancedMesh(tileGeo, tileMat, totalTiles);
  instTiles.castShadow = !lowDetail;
  instTiles.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const colObj = new THREE.Color();
  let tIdx = 0;
  for (const sx of [-1, 1]) {
    const slopeDir = new THREE.Vector3(-sx * Math.cos(roofSlopeAngle), Math.sin(roofSlopeAngle), 0);
    const slopeNormal = new THREE.Vector3(sx * Math.sin(roofSlopeAngle), Math.cos(roofSlopeAngle), 0);
    const eaveStart = new THREE.Vector3(sx * (W / 2 + 0.38), roofBaseY - 0.32, 0);

    for (let r = 0; r < rows; r++) {
      const f = (r + 0.45) / rows;
      for (let c = 0; c < cols; c++) {
        const zOff = -roofDepth / 2 + 0.22 + (c / (cols - 1)) * (roofDepth - 0.44);
        const stagger = (r % 2) * 0.14 - 0.07;
        const p = eaveStart
          .clone()
          .addScaledVector(slopeDir, f * (slopeLen + 0.04))
          .addScaledVector(slopeNormal, 0.12 + (r % 2) * 0.015);
        p.z = Math.max(-roofDepth / 2 + 0.18, Math.min(roofDepth / 2 - 0.18, zOff + stagger));

        dummy.position.copy(p);
        dummy.rotation.set(
          (Math.sin(tIdx * 1.7) * 0.03),
          Math.cos(tIdx * 2.1) * 0.03,
          -sx * roofSlopeAngle + 0.08 * sx
        );
        dummy.scale.set(1, 1 + (tIdx % 3) * 0.06, 1);
        dummy.updateMatrix();
        instTiles.setMatrixAt(tIdx, dummy.matrix);
        colObj.setHex(tilePalette[(tIdx * 7 + r * 3 + c) % tilePalette.length]);
        instTiles.setColorAt(tIdx, colObj);
        tIdx++;
      }
    }
  }
  instTiles.instanceMatrix.needsUpdate = true;
  if (instTiles.instanceColor) instTiles.instanceColor.needsUpdate = true;
  group.add(instTiles);

  // Ridge cap beam along top peak
  const ridgeCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, roofDepth + 0.18, 12),
    new THREE.MeshStandardMaterial({ color: ridgeHex, roughness: 0.78 })
  );
  ridgeCap.rotation.x = Math.PI / 2;
  ridgeCap.position.set(0, roofBaseY + gableH + 0.08, 0);
  group.add(ridgeCap);

  // --- Sculpted Cat Ears on the Roof Gable! (iconic reference silhouette) ---
  const earOuterMat = new THREE.MeshStandardMaterial({ color: earOuterHex, roughness: 0.78 });
  const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xebd1ba, roughness: 0.85 });
  for (const sx of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(sx * 0.86, roofBaseY + gableH - 0.18, D / 2 - 0.62);
    ear.rotation.z = -sx * 0.14;

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.94, 4), earOuterMat);
    cone.rotation.y = Math.PI / 4;
    cone.scale.set(1.0, 1, 0.66);
    cone.position.y = 0.4;
    ear.add(cone);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 4), earInnerMat);
    inner.rotation.y = Math.PI / 4;
    inner.scale.set(0.88, 1, 0.28);
    inner.position.set(0, 0.34, 0.14);
    ear.add(inner);

    group.add(ear);
  }

  // --- Cute Wrought-Iron Fish Weathervane on the Roof Peak! ---
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b3539, roughness: 0.42, metalness: 0.6 });
  const vane = new THREE.Group();
  vane.position.set(0, roofBaseY + gableH + 0.14, 0.75);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.95, 8), ironMat);
  pole.position.y = 0.46;
  vane.add(pole);

  const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 6), ironMat);
  cross.rotation.z = Math.PI / 2;
  cross.position.y = 0.55;
  vane.add(cross);

  // Cute fish body + tail
  const fishBody = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), ironMat);
  fishBody.scale.set(1.45, 0.78, 0.28);
  fishBody.position.set(0.02, 0.92, 0);
  vane.add(fishBody);

  const fishTail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 3), ironMat);
  fishTail.rotation.z = Math.PI / 2;
  fishTail.scale.set(1, 1, 0.3);
  fishTail.position.set(-0.28, 0.92, 0);
  vane.add(fishTail);
  group.add(vane);

  // --- Cobblestone Chimney (own non-stretched UV repeat) + smoke puffs ---
  const chimCobble = createCobblestoneTextures(0.85, 1.85);
  const chimCobbleMat = new THREE.MeshStandardMaterial({
    map: chimCobble.map,
    bumpMap: chimCobble.bumpMap,
    bumpScale: 0.06,
    roughness: 0.92,
  });
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.55, 0.66), chimCobbleMat);
  chimney.position.set(1.12, roofBaseY + 1.32, -0.35);
  group.add(chimney);

  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.16, 0.82), earOuterMat);
  chimCap.position.set(1.12, roofBaseY + 2.14, -0.35);
  group.add(chimCap);

  const puffMat = new THREE.MeshStandardMaterial({ color: 0xfff5e8, roughness: 0.96, transparent: true, opacity: 0.85 });
  const puff1 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), puffMat);
  puff1.position.set(1.12, roofBaseY + 2.5, -0.35);
  group.add(puff1);

  const puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), puffMat);
  puff2.position.set(1.26, roofBaseY + 2.9, -0.38);
  group.add(puff2);

  // --- Front Arched Oak Door (HINGED on left jamb so it swings open!) + Foyer Glow ---
  const doorGroup = new THREE.Group();
  doorGroup.position.set(0.05, 0, D / 2 + 0.04);

  // Warm sunlit interior doorway recess visible when the door swings open!
  const foyerMat = new THREE.MeshStandardMaterial({
    color: 0xffd58a,
    emissive: 0xffb14a,
    emissiveIntensity: 0.72,
    roughness: 0.9,
  });
  const foyerRecess = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.72, 8, 16), foyerMat);
  foyerRecess.scale.z = 0.24;
  foyerRecess.position.set(0, 0.88, -0.02);
  doorGroup.add(foyerRecess);

  const doorFrame = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 0.82, 8, 16), beamMat);
  doorFrame.scale.z = 0.28;
  doorFrame.position.y = 0.94;
  doorGroup.add(doorFrame);

  // Left-hinged pivot group so rotating Y swings the arched oak door wide open!
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.45, 0.88, 0.06);

  const doorPanel = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.72, 8, 16), doorMat);
  doorPanel.scale.z = 0.24;
  doorPanel.position.set(0.45, 0, 0);
  doorPivot.add(doorPanel);

  // Tiny carved brass door handle
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xe6c166, roughness: 0.35, metalness: 0.5 })
  );
  knob.position.set(0.72, -0.02, 0.14);
  doorPivot.add(knob);

  // Tiny paw crest right on the door!
  const pawCrestMat = new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.85 });
  const crestPad = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), pawCrestMat);
  crestPad.scale.set(1.1, 0.9, 0.3);
  crestPad.position.set(0.45, 0.3, 0.13);
  doorPivot.add(crestPad);
  for (const [cx, cy] of [[0.36, 0.41], [0.45, 0.45], [0.54, 0.41]]) {
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 6), pawCrestMat);
    toe.scale.z = 0.3;
    toe.position.set(cx, cy, 0.13);
    doorPivot.add(toe);
  }

  doorGroup.add(doorPivot);

  // Cute curved terracotta awning over the door
  const awning = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 0.58, 14, 1, false, 0, Math.PI),
    earOuterMat
  );
  awning.rotation.z = Math.PI / 2;
  awning.rotation.y = Math.PI / 2;
  awning.scale.set(0.7, 1, 0.65);
  awning.position.set(0, 1.72, 0.25);
  doorGroup.add(awning);

  // Cobblestone doorstep
  const stoop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.2, 0.72), cobbleMat);
  stoop.position.set(0, 0.1, 0.34);
  doorGroup.add(stoop);

  group.add(doorGroup);

  // --- Warm glowing cottage windows ---
  const frontLeftWin = createCottageWindow({ width: 0.56, height: 0.74, withBox: true });
  frontLeftWin.position.set(-1.12, plinthH + 1.05, D / 2 + 0.02);
  group.add(frontLeftWin);

  const frontRightWin = createCottageWindow({ width: 0.56, height: 0.74, withBox: true });
  frontRightWin.position.set(1.16, plinthH + 1.05, D / 2 + 0.02);
  group.add(frontRightWin);

  // Round glowing attic window on the front gable!
  const atticFrame = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.085, 10, 22), beamMat);
  atticFrame.position.set(0, roofBaseY + 0.78, D / 2 + 0.05);
  group.add(atticFrame);

  const atticGlow = new THREE.Mesh(
    new THREE.CircleGeometry(0.39, 20),
    new THREE.MeshStandardMaterial({
      color: 0xffe5a0,
      emissive: 0xffb84f,
      emissiveIntensity: 0.85,
      roughness: 0.35,
    })
  );
  atticGlow.position.set(0, roofBaseY + 0.78, D / 2 + 0.055);
  group.add(atticGlow);

  // Cross mullions on round attic window
  const aV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.78, 0.08), beamMat);
  aV.position.set(0, roofBaseY + 0.78, D / 2 + 0.07);
  group.add(aV);
  const aH = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.055, 0.08), beamMat);
  aH.position.set(0, roofBaseY + 0.78, D / 2 + 0.07);
  group.add(aH);

  // Side windows
  const sideWinR = createCottageWindow({ width: 0.62, height: 0.74, withBox: true });
  sideWinR.rotation.y = Math.PI / 2;
  sideWinR.position.set(W / 2 + 0.02, plinthH + 1.08, 0.15);
  group.add(sideWinR);

  const sideWinL = createCottageWindow({ width: 0.62, height: 0.74, withBox: true });
  sideWinL.rotation.y = -Math.PI / 2;
  sideWinL.position.set(-W / 2 - 0.02, plinthH + 1.08, 0.15);
  group.add(sideWinL);

  // Hanging wall lantern beside the front door with warm point light
  const wallLantern = new THREE.Group();
  wallLantern.position.set(-0.78, 1.54, D / 2 + 0.34);
  const lBracket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.28), ironMat);
  lBracket.position.set(0, 0.14, -0.14);
  wallLantern.add(lBracket);

  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.1, 6), ironMat);
  lCap.position.set(0, 0.12, 0);
  wallLantern.add(lCap);

  const lGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.07, 0.22, 6),
    new THREE.MeshStandardMaterial({
      color: 0xffeba8,
      emissive: 0xffb854,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  wallLantern.add(lGlass);

  const lGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex.glowWarm, transparent: true, opacity: 0.65, depthWrite: false })
  );
  lGlow.scale.set(0.95, 0.95, 1);
  wallLantern.add(lGlow);

  const lPoint = !lowDetail ? new THREE.PointLight(0xffb45c, 2.0, 4.8, 1.8) : null;
  if (lPoint) {
    lPoint.position.set(0, 0, 0.12);
    wallLantern.add(lPoint);
  }
  group.add(wallLantern);

  // Flowerpots flanking the front door
  const potL = createFlowerPot({ flowerColor: 0xf4a4bc });
  potL.position.set(-0.98, 0, D / 2 + 0.56);
  group.add(potL);
  const potR = createFlowerPot({ flowerColor: 0xffe28f });
  potR.position.set(1.06, 0, D / 2 + 0.56);
  group.add(potR);

  // Dense climbing ivy cluster hugging front-right timber post
  const ivyColors = [0x547c3e, 0x67914c, 0x7aa658];
  const ivyCoords = [
    [1.72, 0.72, D / 2 + 0.08, 0.11], [1.62, 0.84, D / 2 + 0.1, 0.09], [1.76, 0.96, D / 2 + 0.08, 0.1],
    [1.66, 1.12, D / 2 + 0.1, 0.12], [1.75, 1.24, D / 2 + 0.08, 0.09], [1.62, 1.38, D / 2 + 0.1, 0.11],
    [1.74, 1.52, D / 2 + 0.09, 0.1], [1.65, 1.66, D / 2 + 0.1, 0.12], [1.56, 1.82, D / 2 + 0.09, 0.1],
    [1.7, 1.92, D / 2 + 0.08, 0.09], [1.52, 2.04, D / 2 + 0.08, 0.11], [1.4, 2.15, D / 2 + 0.07, 0.09],
    [1.82, 1.04, D / 2 - 0.1, 0.1], [1.8, 1.34, D / 2 - 0.12, 0.09],
  ];
  ivyCoords.forEach(([ix, iy, iz, r], i) => {
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(r, 8, 6),
      new THREE.MeshStandardMaterial({ color: ivyColors[i % ivyColors.length], roughness: 0.9 })
    );
    leaf.scale.set(1.15, 0.82, 0.65);
    leaf.position.set(ix, iy, iz);
    group.add(leaf);
  });

  enableShadows(group);
  // Keep the delicate iron fish vane from throwing a giant silhouette onto the tree behind it
  vane.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  tagInteractive(
    group,
    info || {
      id: 'unit-cottage',
      kind: 'done',
      title: 'Stacks & Queues',
      badge: 'Cat house · Done',
      description: 'Finished unit! A sunlit storybook cottage with layered terracotta tiles, cat-ear gables, a fish weathervane, glowing windows, and a warm wall lantern.',
    }
  );
  return { group, puff1, puff2, vane, doorPivot, doorWorldOffset: new THREE.Vector3(0.05, 1.0, D / 2 + 0.15) };
}

/**
 * Giant cosy textured yarn ball prop (pink or blue!).
 */
export function createGiantYarnBall({ color = 'pink', scale = 1 } = {}) {
  const tex = getTextures();
  const group = new THREE.Group();
  const map = color === 'blue' ? tex.yarnBlue : tex.yarnPink;
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 22, 18),
    new THREE.MeshStandardMaterial({ map, roughness: 0.92 })
  );
  ball.position.y = 0.44;
  group.add(ball);

  // Little loose curling yarn tail
  const strandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.16, 0.18),
    new THREE.Vector3(0.58, 0.06, 0.42),
    new THREE.Vector3(0.84, 0.05, 0.34),
    new THREE.Vector3(1.02, 0.04, 0.56),
  ]);
  const strand = new THREE.Mesh(
    new THREE.TubeGeometry(strandCurve, 14, 0.032, 6, false),
    new THREE.MeshStandardMaterial({
      color: color === 'blue' ? 0x628fb2 : 0xcf6d8a,
      roughness: 0.92,
    })
  );
  group.add(strand);

  group.scale.setScalar(scale);
  return enableShadows(group);
}

/**
 * Unit status "in_progress": warm open study box with a textured yarn ball tucked inside!
 */
export function createStorybookBox({ info, yarnColor = 'pink' } = {}) {
  const tex = getTextures();
  const group = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ map: tex.woodFence, color: 0xe8c499, roughness: 0.88 });
  const insideMat = new THREE.MeshStandardMaterial({ color: 0x6b503b, roughness: 0.96 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.66, 0.98), boxMat);
  base.position.y = 0.33;
  group.add(base);

  const cavity = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.06, 0.84), insideMat);
  cavity.position.y = 0.65;
  group.add(cavity);

  // Open side flaps angled slightly like cat ears
  const flapGeo = new THREE.BoxGeometry(0.42, 0.05, 0.96);
  const flapL = new THREE.Mesh(flapGeo, boxMat);
  flapL.position.set(-0.7, 0.78, 0);
  flapL.rotation.z = 0.68;
  group.add(flapL);

  const flapR = new THREE.Mesh(flapGeo, boxMat);
  flapR.position.set(0.7, 0.78, 0);
  flapR.rotation.z = -0.68;
  group.add(flapR);

  const flapF = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.05, 0.32), boxMat);
  flapF.position.set(0, 0.62, 0.62);
  flapF.rotation.x = 0.52;
  group.add(flapF);

  // Textured yarn ball peeking out
  const yarn = createGiantYarnBall({ color: yarnColor, scale: 0.68 });
  yarn.position.set(0.16, 0.54, 0.02);
  group.add(yarn);

  enableShadows(group);
  tagInteractive(
    group,
    info || {
      id: 'unit-box',
      kind: 'in_progress',
      title: 'Trees & Traversals',
      badge: 'Box · In progress',
      description: 'Warm study box in progress with a pink yarn ball ready for the next session.',
    }
  );
  return { group };
}

/**
 * Unit status "not_started": plush quilted pastel cushion resting in the garden.
 */
export function createStorybookCushion({ info, color = 0xe8a8bc, rimColor = 0xcf829a } = {}) {
  const group = new THREE.Group();
  const pillowMat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.88 });

  const pillow = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 16), pillowMat);
  pillow.scale.set(1.12, 0.32, 0.98);
  pillow.position.y = 0.2;
  group.add(pillow);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.085, 10, 26), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.06, 0.94, 1);
  rim.position.y = 0.19;
  group.add(rim);

  const btn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12),
    new THREE.MeshStandardMaterial({ color: 0xf7e3aa, roughness: 0.65 })
  );
  btn.position.y = 0.4;
  group.add(btn);

  // Corner cream tassels
  const tasselMat = new THREE.MeshStandardMaterial({ color: 0xfff2dd, roughness: 0.9 });
  for (const [tx, tz] of [[-0.6, 0.46], [0.6, 0.46], [-0.6, -0.46], [0.6, -0.46]]) {
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), tasselMat);
    t.position.set(tx, 0.12, tz);
    group.add(t);
  }

  enableShadows(group);
  tagInteractive(
    group,
    info || {
      id: 'unit-cushion',
      kind: 'not_started',
      title: 'Graph Algorithms',
      badge: 'Cushion · Not started',
      description: 'A plush stitched cushion waiting warmly in the sunny garden for you to begin.',
    }
  );
  return { group };
}

/**
 * Adorable FOUR-LEGGED storybook ginger tabby cat ("Mochi") with textured stripes,
 * cream chest/muzzle/paws, gentle swaying tail, ear twitch, head bob & blinking!
 */
export function createFourLeggedCat({ name = 'Mochi', profile = null, info } = {}) {
  const tex = getTextures();
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  const furTex = profile
    ? createTabbyFurTexture(profile.furBase, profile.furStripe, profile.furLight)
    : tex.tabby;
  const furMat = new THREE.MeshStandardMaterial({ map: furTex, roughness: 0.8 });
  const creamMat = new THREE.MeshStandardMaterial({ color: profile?.cream ?? 0xfff2dc, roughness: 0.82 });
  const earInnerMat = new THREE.MeshStandardMaterial({ color: profile?.earInner ?? 0xf0afc0, roughness: 0.85 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0xd97d8e, roughness: 0.55 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x3b2a24, roughness: 0.18 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const stripeMat = new THREE.MeshStandardMaterial({ color: profile?.furStripe ?? 0xbf6a32, roughness: 0.8 });
  const collarMat = new THREE.MeshStandardMaterial({ color: profile?.collar ?? 0xd96e62, roughness: 0.5 });
  const bellMat = new THREE.MeshStandardMaterial({ color: 0xffe07d, roughness: 0.3, metalness: 0.28 });

  // Horizontal plump cat torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.44, 10, 16), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.36, 0);
  bodyRoot.add(torso);

  // Cream chest bib + dainty collar with golden bell
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), creamMat);
  chest.position.set(0, 0.33, 0.25);
  bodyRoot.add(chest);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 8, 18), collarMat);
  collar.rotation.x = Math.PI / 2 - 0.18;
  collar.position.set(0, 0.48, 0.22);
  bodyRoot.add(collar);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), bellMat);
  bell.position.set(0, 0.41, 0.41);
  bodyRoot.add(bell);

  // Four cute little legs with cream socks!
  const legs = [
    [-0.13, 0.22],
    [0.13, 0.22],
    [-0.13, -0.22],
    [0.13, -0.22],
  ];
  for (const [lx, lz] of legs) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.24, 10), furMat);
    leg.position.set(lx, 0.17, lz);
    bodyRoot.add(leg);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), creamMat);
    paw.scale.set(1, 0.65, 1.25);
    paw.position.set(lx, 0.05, lz + 0.025);
    bodyRoot.add(paw);
  }

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0.36);
  bodyRoot.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), furMat);
  skull.scale.set(1.12, 0.94, 0.98);
  head.add(skull);

  // Cream muzzle puffs
  for (const side of [-1, 1]) {
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), creamMat);
    muzzle.position.set(side * 0.065, -0.07, 0.22);
    head.add(muzzle);
  }

  // Forehead tabby M-stripes
  for (const ox of [-0.07, 0, 0.07]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.09, 0.04), stripeMat);
    st.position.set(ox, 0.14, 0.22);
    st.rotation.x = -0.35;
    head.add(st);
  }

  // Upright cute ears with pivots
  const makeEar = (side) => {
    const p = new THREE.Group();
    p.position.set(side * 0.17, 0.18, 0.02);
    p.rotation.z = -side * 0.22;

    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 10), furMat);
    outer.scale.set(1, 1, 0.65);
    outer.position.y = 0.09;
    p.add(outer);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.14, 8), earInnerMat);
    inner.scale.set(1, 1, 0.4);
    inner.position.set(0, 0.075, 0.036);
    p.add(inner);

    head.add(p);
    return p;
  };
  const leftEar = makeEar(-1);
  const rightEar = makeEar(1);

  // Warm expressive button eyes
  const eyes = [];
  for (const side of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(side * 0.105, 0.02, 0.235);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), eyeMat);
    eg.add(ball);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), shineMat);
    spark.position.set(side * 0.012, 0.016, 0.036);
    eg.add(spark);
    head.add(eg);
    eyes.push(eg);
  }

  // Tiny pink triangle/button nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), noseMat);
  nose.scale.set(1.2, 0.85, 0.8);
  nose.position.set(0, -0.04, 0.275);
  head.add(nose);

  // Whiskers
  const whiskerMat = new THREE.MeshStandardMaterial({ color: 0x4d3a30, roughness: 0.9 });
  for (const side of [-1, 1]) {
    for (const pitch of [-0.14, 0.14]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 5), whiskerMat);
      w.rotation.z = Math.PI / 2 + side * pitch;
      w.position.set(side * 0.22, -0.06 + pitch * 0.1, 0.2);
      head.add(w);
    }
  }

  // Expressive curled tabby tail swaying gently!
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.42, -0.36);
  const tCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.18, -0.22),
    new THREE.Vector3(0.04, 0.46, -0.24),
    new THREE.Vector3(0.02, 0.62, -0.08),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 14, 0.056, 8, false), furMat);
  tailPivot.add(tailMesh);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), creamMat);
  tailTip.position.set(0.02, 0.62, -0.08);
  tailPivot.add(tailTip);
  bodyRoot.add(tailPivot);

  // Slightly scale up for charming diorama readability
  root.scale.setScalar(1.38);
  enableShadows(root);
  tagInteractive(
    root,
    info || {
      id: `cat-${name.toLowerCase()}`,
      kind: 'cat',
      title: name,
      badge: 'Ginger Tabby · Data Structures',
      description: `${name} loves napping on the warm cobblestones outside the cat-ear cottage and greets you gently whenever you come to study.`,
    }
  );

  return {
    group: root,
    animate(t) {
      const breathe = Math.sin(t * 2.2);
      torso.scale.set(1 + breathe * 0.018, 1, 1 - breathe * 0.015);
      head.position.y = 0.62 + breathe * 0.014;
      head.rotation.y = Math.sin(t * 0.72) * 0.16;
      head.rotation.z = Math.sin(t * 0.95) * 0.04;

      tailPivot.rotation.y = Math.sin(t * 2.0) * 0.34;
      tailPivot.rotation.x = Math.cos(t * 1.2) * 0.05;

      const tc = t % 4.4;
      const twitch = tc < 0.25 ? Math.sin((tc / 0.25) * Math.PI) * 0.24 : 0;
      rightEar.rotation.z = -0.22 - twitch;
      leftEar.rotation.z = 0.22 + Math.sin(t * 0.8) * 0.03;

      const bc = t % 3.9;
      const eyeSy = bc > 3.65 && bc < 3.82 ? 0.14 : 1;
      for (const e of eyes) e.scale.y = eyeSy;
    },
  };
}
