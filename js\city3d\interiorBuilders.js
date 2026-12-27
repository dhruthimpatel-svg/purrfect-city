/**
 * Cozy storybook cottage INTERIOR builder for Purrfect City:
 * - Warm oak plank floor, woven pastel circular rug, cream plaster walls, walnut beams
 * - Two sunlit arched windows with warm light shafts & cozy bookshelf backdrop
 * - 5 adorable distinct chapter items:
 *     0: Book Stack       (tied with pastel ribbon & bookmark)
 *     1: Yarn Basket      (woven wicker basket overflowing with wound yarn balls)
 *     2: Cozy Lantern     (warm brass-and-glass tabletop lantern)
 *     3: Teapot & Teacup  (pastel ceramic teapot with spout, lid knob & tiny teacup)
 *     4: Treasure Chest   (rounded wooden chest with brass bands & golden clasp)
 * - Item states:
 *     not_started → resting (calm matte)
 *     in_progress → softly glowing (warm pulsing halo ring + gentle point/emissive glow)
 *     done        → sparkling (bright golden aura + twinkling orbiting star sparkles!)
 */

import * as THREE from 'three';
import { createFourLeggedCat } from './builders.js';
import { createPlayerPinkCat } from './playerCat.js';
import { EXTRA_ITEM_BUILDERS, getRoomTheme } from './roomThemes.js';
import {
  createGlowTexture,
  createPlasterTexture,
  createWoodTexture,
  createYarnTexture,
} from './textures.js';

export const INTERIOR_ITEM_TYPES = [
  { key: 'books', label: 'Book Stack' },
  { key: 'yarn', label: 'Yarn Basket' },
  { key: 'lantern', label: 'Cozy Lantern' },
  { key: 'teapot', label: 'Teapot & Cup' },
  { key: 'chest', label: 'Treasure Chest' },
];

// Cozy horseshoe table/shelf placement inside the room (all 5 items clearly readable!)
export const INTERIOR_SLOTS = [
  { x: -3.45, z: -0.65, rotY: 0.35 },   // Book Stack (left)
  { x: -1.8,  z: -2.0,  rotY: 0.22 },   // Yarn Basket (back-left)
  { x:  0.0,  z: -2.45, rotY: 0.0 },    // Cozy Lantern (center hero)
  { x:  1.8,  z: -2.0,  rotY: -0.22 },  // Teapot & Cup (back-right)
  { x:  3.45, z: -0.65, rotY: -0.35 },  // Treasure Chest (right)
];

function enableShadows(root) {
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return root;
}

function tagInteractive(root, info) {
  root.userData.interactiveInfo = info;
  root.traverse((o) => {
    o.userData.interactiveRoot = root;
    o.userData.interactiveInfo = info;
  });
  return root;
}

/**
 * Tiny 4-point star geometry for sparkling "done" items.
 */
function createStarSparkle(color = 0xffe885, size = 0.14) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color });
  const a = new THREE.Mesh(new THREE.OctahedronGeometry(size, 0), mat);
  a.scale.set(0.55, 1.45, 0.55);
  g.add(a);
  const b = new THREE.Mesh(new THREE.OctahedronGeometry(size, 0), mat);
  b.scale.set(1.45, 0.55, 0.55);
  g.add(b);
  return g;
}

/**
 * Cozy wooden pedestal/side table that holds one module item.
 */
function createItemTable(woodMat, topHex = 0xe9d3b8, clothHex = 0xfff8ed) {
  const g = new THREE.Group();
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.85, 10), woodMat);
  leg.position.y = 0.425;
  g.add(leg);

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.1, 16), woodMat);
  foot.position.y = 0.05;
  g.add(foot);

  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.72, 0.12, 20),
    new THREE.MeshStandardMaterial({ color: topHex, roughness: 0.78 })
  );
  top.position.y = 0.88;
  g.add(top);

  const cloth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.6, 0.03, 18),
    new THREE.MeshStandardMaterial({ color: clothHex, roughness: 0.92 })
  );
  cloth.position.y = 0.945;
  g.add(cloth);

  return g;
}

/** Item 0: Pastel stacked books tied with ribbon & bookmark. */
function buildBookStack() {
  const g = new THREE.Group();
  const specs = [
    { w: 0.74, h: 0.15, d: 0.56, col: 0x8a75b8, rot: 0.05 },
    { w: 0.68, h: 0.14, d: 0.52, col: 0xd9846c, rot: -0.18 },
    { w: 0.62, h: 0.13, d: 0.46, col: 0x73a682, rot: 0.14 },
  ];
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xfff4df, roughness: 0.92 });
  let y = 0;
  for (const s of specs) {
    const b = new THREE.Group();
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(s.w, s.h, s.d),
      new THREE.MeshStandardMaterial({ color: s.col, roughness: 0.75 })
    );
    cover.position.y = s.h / 2;
    b.add(cover);
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(s.w - 0.06, s.h - 0.04, s.d - 0.06),
      pageMat
    );
    pages.position.set(0.035, s.h / 2, 0.02);
    b.add(pages);
    b.position.y = y;
    b.rotation.y = s.rot;
    g.add(b);
    y += s.h;
  }
  // Cute ribbon bookmark dangling over the top book
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.04, 0.5),
    new THREE.MeshStandardMaterial({ color: 0xf7c56b, roughness: 0.6 })
  );
  ribbon.position.set(0.08, y + 0.01, 0.08);
  g.add(ribbon);
  return g;
}

/** Item 1: Woven wicker yarn basket overflowing with colourful wound yarn. */
function buildYarnBasket() {
  const g = new THREE.Group();
  const wickerMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#c29460', '#8f6538', 6),
    roughness: 0.9,
  });
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.42, 16), wickerMat);
  basket.position.y = 0.21;
  g.add(basket);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 8, 20), wickerMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.42;
  g.add(rim);

  const yarnSpecs = [
    [-0.14, 0.46, 0.08, 0.2, createYarnTexture('#e084a0', '#b85b77', '#f7b9ca')],
    [0.16, 0.48, -0.06, 0.19, createYarnTexture('#7fa8cc', '#577c9e', '#b6d3eb')],
    [0.02, 0.58, 0.12, 0.17, createYarnTexture('#edd077', '#bfa042', '#fae7a8')],
  ];
  for (const [x, y, z, r, map] of yarnSpecs) {
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(r, 14, 12),
      new THREE.MeshStandardMaterial({ map, roughness: 0.9 })
    );
    ball.position.set(x, y, z);
    g.add(ball);
  }
  // Tiny wooden knitting needles poking out
  const needleMat = new THREE.MeshStandardMaterial({ color: 0x6b472f, roughness: 0.7 });
  for (const [nx, nz, rz] of [[-0.2, -0.1, 0.45], [0.22, -0.08, -0.5]]) {
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.65, 6), needleMat);
    n.position.set(nx, 0.68, nz);
    n.rotation.z = rz;
    g.add(n);
  }
  return g;
}

/** Item 2: Cozy brass & amber glass tabletop lantern. */
function buildCozyLantern() {
  const g = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc29349, roughness: 0.35, metalness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x4b3c36, roughness: 0.45, metalness: 0.5 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.1, 10), darkMat);
  base.position.y = 0.05;
  g.add(base);

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.18, 0.48, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffeba6,
      emissive: 0xffbe52,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  glass.position.y = 0.34;
  g.add(glass);

  // Corner struts
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 6), brassMat);
    strut.position.set(Math.cos(a) * 0.22, 0.34, Math.sin(a) * 0.22);
    g.add(strut);
  }

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.24, 8), darkMat);
  cap.position.y = 0.69;
  g.add(cap);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 14), brassMat);
  ring.position.y = 0.86;
  g.add(ring);
  return g;
}

/** Item 3: Cute pastel ceramic teapot & matching teacup. */
function buildTeapot() {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0x9ac6b8, roughness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfff3de, roughness: 0.45 });

  // Teapot belly
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), potMat);
  body.scale.set(1.05, 0.84, 1.05);
  body.position.set(-0.08, 0.26, 0);
  g.add(body);

  // Lid & knob
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.08, 14), trimMat);
  lid.position.set(-0.08, 0.52, 0);
  g.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf4c273, roughness: 0.4 }));
  knob.position.set(-0.08, 0.6, 0);
  g.add(knob);

  // Curved spout
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, 0.22, 0),
    new THREE.Vector3(0.36, 0.32, 0),
    new THREE.Vector3(0.42, 0.46, 0),
  ]);
  const spout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 10, 0.055, 8, false), potMat);
  g.add(spout);

  // Curved handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, 0.38, 0),
    new THREE.Vector3(-0.56, 0.28, 0),
    new THREE.Vector3(-0.36, 0.14, 0),
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 12, 0.042, 8, false), trimMat);
  g.add(handle);

  // Tiny teacup right beside it
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.16, 12), trimMat);
  cup.position.set(0.34, 0.08, 0.26);
  g.add(cup);
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.035, 14), potMat);
  saucer.position.set(0.34, 0.018, 0.26);
  g.add(saucer);
  return g;
}

/** Item 4: Cute rounded wooden treasure chest with brass bands & clasp. */
function buildTreasureChest() {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#9b6943', '#663f24', 3),
    roughness: 0.78,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe3b959, roughness: 0.32, metalness: 0.55 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.52), woodMat);
  base.position.y = 0.17;
  g.add(base);

  // Rounded barrel lid
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.76, 14, 1, false, 0, Math.PI),
    woodMat
  );
  lid.rotation.z = Math.PI / 2;
  lid.rotation.y = Math.PI / 2;
  lid.position.set(0, 0.34, 0);
  g.add(lid);

  // Brass straps
  for (const bx of [-0.26, 0.26]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.36, 0.545), brassMat);
    strap.position.set(bx, 0.18, 0);
    g.add(strap);
    const lidStrap = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.03, 6, 14, Math.PI), brassMat);
    lidStrap.rotation.y = Math.PI / 2;
    lidStrap.position.set(bx, 0.34, 0);
    g.add(lidStrap);
  }

  // Front golden lock plate & tiny gem
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.05), brassMat);
  lock.position.set(0, 0.31, 0.275);
  g.add(lock);
  const keyhole = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0x3b2c26 })
  );
  keyhole.position.set(0, 0.31, 0.3);
  g.add(keyhole);
  return g;
}

const DEFAULT_ITEM_MAP = {
  books: buildBookStack,
  yarn: buildYarnBasket,
  lantern: buildCozyLantern,
  teapot: buildTeapot,
  chest: buildTreasureChest,
  ...EXTRA_ITEM_BUILDERS,
};

/**
 * Wrap any item with its status visual state:
 * - not_started: resting (calm matte)
 * - in_progress: softly glowing (warm amber aura halo + gentle point light)
 * - done:        sparkling (bright golden aura + twinkling orbiting star sparkles!)
 */
function decorateItemState(itemGroup, status, glowTex, lowDetail) {
  let stateFx = { status, glowHalo: null, stars: [], ring: null, light: null };

  if (status === 'in_progress' || status === 'done') {
    const isDone = status === 'done';
    const ringMat = new THREE.MeshBasicMaterial({
      color: isDone ? 0xffe47c : 0xffcb7a,
      transparent: true,
      opacity: isDone ? 0.78 : 0.55,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 8, 28), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.03;
    itemGroup.add(ring);
    stateFx.ring = ring;

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: isDone ? 0xffe694 : 0xffcf88,
        transparent: true,
        opacity: isDone ? 0.72 : 0.45,
        depthWrite: false,
      })
    );
    halo.position.y = 0.42;
    halo.scale.set(isDone ? 1.85 : 1.5, isDone ? 1.85 : 1.5, 1);
    itemGroup.add(halo);
    stateFx.glowHalo = halo;

    if (!lowDetail) {
      const pt = new THREE.PointLight(isDone ? 0xffe07d : 0xffc06a, isDone ? 2.4 : 1.45, 3.6, 1.8);
      pt.position.set(0, 0.55, 0.1);
      itemGroup.add(pt);
      stateFx.light = pt;
    }

    if (isDone) {
      for (let i = 0; i < 4; i++) {
        const star = createStarSparkle(i % 2 === 0 ? 0xfff3a8 : 0xffd170, 0.1);
        star.userData.orbitAngle = (i / 4) * Math.PI * 2;
        star.userData.baseY = 0.55 + (i % 2) * 0.25;
        itemGroup.add(star);
        stateFx.stars.push(star);
      }
    }
  }

  return stateFx;
}

/**
 * Build the complete sunlit cozy cottage interior room with 5 labelled chapter items
 * and the subject's resident cat lounging warmly on the rug!
 */
export function createHouseInterior({
  subjectName = 'Data Structures',
  subjectColour = 'lavender',
  catProfile = null,
  modules = [], // array of up to 5: { id, unitId, title, status, source }
  lowDetail = false,
} = {}) {
  const theme = getRoomTheme(subjectColour);
  const root = new THREE.Group();
  const plasterTex = createPlasterTexture();
  const floorTex = createWoodTexture('#b58559', '#7d5634', 8);
  floorTex.repeat.set(3, 3);
  const beamTex = createWoodTexture('#6b4b38', '#4a3224', 0);
  const glowTex = createGlowTexture('rgba(255, 228, 148, 0.95)', 'rgba(255, 196, 88, 0)');

  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.84 });
  const wallMat = new THREE.MeshStandardMaterial({ map: plasterTex, color: theme.wallColor, roughness: 0.92 });
  const beamMat = new THREE.MeshStandardMaterial({ map: beamTex, color: 0xe6d2be, roughness: 0.84 });

  // --- Cozy Rounded Cottage Room Shell ---
  const floor = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.25, 8.6), floorMat);
  floor.position.y = -0.125;
  floor.receiveShadow = true;
  root.add(floor);

  // Back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.4, 5.2, 0.35), wallMat);
  backWall.position.set(0, 2.6, -4.15);
  backWall.receiveShadow = true;
  root.add(backWall);

  // Left & Right side walls (tapered softly forward)
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 8.6), wallMat);
    wall.position.set(side * 5.55, 2.6, 0);
    wall.receiveShadow = true;
    root.add(wall);

    // Cozy walnut wainscoting panel
    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.15, 8.6), beamMat);
    wainscot.position.set(side * 5.52, 0.575, 0);
    root.add(wainscot);
  }
  const backWainscot = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.15, 0.4), beamMat);
  backWainscot.position.set(0, 0.575, -4.12);
  root.add(backWainscot);

  // Decorative dark-walnut beams framing the walls
  for (const bx of [-5.38, -2.5, 2.5, 5.38]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 5.2, 0.3), beamMat);
    post.position.set(bx, 2.6, -3.95);
    root.add(post);
  }
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.28, 0.34), beamMat);
  topBeam.position.set(0, 5.05, -3.95);
  root.add(topBeam);

  // --- Two Glowing Sunlit Windows on the Back Wall ---
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffeec2,
    emissive: 0xffd080,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  for (const wx of [-3.9, 3.9]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.05, 0.16), beamMat);
    winFrame.position.set(wx, 2.85, -3.92);
    root.add(winFrame);

    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.78, 0.08), winGlowMat);
    pane.position.set(wx, 2.85, -3.86);
    root.add(pane);

    const mV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.82, 0.12), beamMat);
    mV.position.set(wx, 2.85, -3.83);
    root.add(mV);
    const mH = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.12), beamMat);
    mH.position.set(wx, 2.95, -3.83);
    root.add(mH);

    // Subtle soft sunbeam glow wash on the floor
    const sunPatch = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.8),
      new THREE.MeshBasicMaterial({
        color: 0xffe9b0,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      })
    );
    sunPatch.rotation.x = -Math.PI / 2;
    sunPatch.position.set(wx * 0.72, 0.02, -1.5);
    root.add(sunPatch);
  }

  // --- Cozy center bookshelf silhouette on back wall ---
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.75, 0.55), beamMat);
  shelf.position.set(0, 1.375, -3.72);
  root.add(shelf);
  const shelfColors = [0xb39fe0, 0xd9846c, 0x86b58f, 0x85a9cc, 0xdfb65c, 0xda94a8];
  for (let row = 0; row < 3; row++) {
    const sy = 0.78 + row * 0.78;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.08, 0.5), floorMat);
    plank.position.set(0, sy - 0.1, -3.66);
    root.add(plank);
    for (let b = 0; b < 7; b++) {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.18 + (b % 2) * 0.05, 0.42 + ((b + row) % 3) * 0.06, 0.34),
        new THREE.MeshStandardMaterial({ color: shelfColors[(b + row * 2) % shelfColors.length], roughness: 0.8 })
      );
      book.position.set(-0.92 + b * 0.3, sy + 0.16, -3.6);
      root.add(book);
    }
  }

  // --- Woven Pastel Circular Rug (themed per house!) ---
  const rugOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(2.9, 2.95, 0.04, 36),
    new THREE.MeshStandardMaterial({ color: theme.rugOuter, roughness: 0.96 })
  );
  rugOuter.position.set(0, 0.02, -0.3);
  rugOuter.receiveShadow = true;
  root.add(rugOuter);

  const rugInner = new THREE.Mesh(
    new THREE.CylinderGeometry(2.25, 2.25, 0.045, 32),
    new THREE.MeshStandardMaterial({ color: theme.rugInner, roughness: 0.96 })
  );
  rugInner.position.set(0, 0.022, -0.3);
  rugInner.receiveShadow = true;
  root.add(rugInner);

  const rugCenter = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 0.05, 28),
    new THREE.MeshStandardMaterial({ color: theme.rugCenter, roughness: 0.96 })
  );
  rugCenter.position.set(0, 0.025, -0.3);
  rugCenter.receiveShadow = true;
  root.add(rugCenter);

  // --- Resident Cat curling peacefully on the rug ---
  const residentCat = createFourLeggedCat({
    name: catProfile?.name || 'Taro',
    profile: catProfile,
    info: {
      id: 'interior-cat',
      kind: 'cat',
      title: `${catProfile?.name || 'Taro'} (${subjectName})`,
      badge: `${catProfile?.breed || 'Lilac Shorthair'} · Keeping you company`,
      description: `${catProfile?.name || 'Taro'} loves keeping watch over these 5 chapters. Click any item on the tables to log study or change its status!`,
    },
  });
  residentCat.group.position.set(0.55, 0.05, 1.25);
  residentCat.group.rotation.y = 0.2;
  residentCat.group.scale.setScalar(1.26);
  root.add(residentCat.group);

  // --- Player's pink cat with specs visiting inside on the right side of the rug! ---
  const visitorCat = createPlayerPinkCat();
  visitorCat.group.position.set(2.35, 0.05, 1.65);
  visitorCat.group.rotation.y = -0.68;
  visitorCat.group.scale.setScalar(1.18);
  root.add(visitorCat.group);

  // --- Cozy Writing Desk with Letter-Style Open Notebook (front-left) ---
  const desk = new THREE.Group();
  desk.position.set(-2.55, 0, 1.85);
  desk.rotation.y = 0.48;

  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 1.05), beamMat);
  deskTop.position.y = 0.86;
  desk.add(deskTop);

  // Four sturdy wooden desk legs + front apron drawer
  for (const [lx, lz] of [[-0.76, -0.42], [0.76, -0.42], [-0.76, 0.42], [0.76, 0.42]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.84, 8), beamMat);
    leg.position.set(lx, 0.42, lz);
    desk.add(leg);
  }
  const apron = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.18, 0.84), floorMat);
  apron.position.y = 0.72;
  desk.add(apron);
  const drawerKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xe6c166, roughness: 0.3, metalness: 0.5 })
  );
  drawerKnob.position.set(0, 0.72, 0.44);
  desk.add(drawerKnob);

  // Open letter-style notebook sitting on the desk!
  const coverMat = new THREE.MeshStandardMaterial({ color: 0xa4625a, roughness: 0.78 });
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xfff7e6, roughness: 0.94 });
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.04, 0.64), coverMat);
  cover.position.set(-0.14, 0.93, 0.02);
  cover.rotation.y = -0.06;
  desk.add(cover);

  const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.045, 0.56), pageMat);
  pageL.position.set(-0.36, 0.955, 0.01);
  pageL.rotation.set(0, -0.06, -0.06);
  desk.add(pageL);

  const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.045, 0.56), pageMat);
  pageR.position.set(0.06, 0.955, 0.03);
  pageR.rotation.set(0, -0.06, 0.06);
  desk.add(pageR);

  // Pastel silk ribbon bookmark
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.02, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xf4b6c4, roughness: 0.55 })
  );
  ribbon.position.set(-0.12, 0.98, 0.14);
  ribbon.rotation.y = 0.08;
  desk.add(ribbon);

  // Little wax-seal envelope beside the notebook
  const env = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.025, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xfae8cd, roughness: 0.9 })
  );
  env.position.set(0.56, 0.92, 0.14);
  env.rotation.y = 0.24;
  desk.add(env);
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.02, 10),
    new THREE.MeshStandardMaterial({ color: 0xc95f56, roughness: 0.45 })
  );
  seal.position.set(0.56, 0.94, 0.14);
  desk.add(seal);

  // Tiny brass inkpot + feather quill
  const inkpot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.075, 0.14, 10),
    new THREE.MeshStandardMaterial({ color: 0x4b4257, roughness: 0.35, metalness: 0.45 })
  );
  inkpot.position.set(0.56, 0.98, -0.2);
  desk.add(inkpot);
  const quill = new THREE.Mesh(
    new THREE.ConeGeometry(0.045, 0.42, 6),
    new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.85 })
  );
  quill.scale.set(0.45, 1, 1);
  quill.position.set(0.62, 1.2, -0.22);
  quill.rotation.z = -0.35;
  desk.add(quill);

  enableShadows(desk);
  const notebookInfo = {
    id: 'subject-notebook',
    kind: 'notebook',
    title: `${subjectName} Notebook`,
    badge: 'Letter Notebook · Auto-saved',
    description: 'Class records, pending work (synced live with the Post Office), important points, and free notes.',
  };
  tagInteractive(desk, notebookInfo);
  root.add(desk);

  // --- Build the 5 Module Item Tables & Track State FX ---
  const pickables = [residentCat.group, desk];
  const itemEntries = [];
  const labelAnchors = [
    {
      id: 'subject-notebook',
      title: 'Subject Notebook',
      itemLabel: 'Letter Notebook',
      status: 'notebook',
      info: notebookInfo,
      worldPos: new THREE.Vector3(-2.55, 1.32, 1.85),
    },
  ];

  for (let i = 0; i < 5; i++) {
    const slot = INTERIOR_SLOTS[i];
    const mod = modules[i] || {
      id: `preview-${i}`,
      unitId: null,
      title: `Chapter ${i + 1}`,
      status: i === 0 || i === 4 ? 'done' : i === 1 || i === 2 ? 'in_progress' : 'not_started',
      source: 'preview',
    };
    const itemType = theme.items[i] || INTERIOR_ITEM_TYPES[i];

    const tableGroup = new THREE.Group();
    tableGroup.position.set(slot.x, 0, slot.z);
    tableGroup.rotation.y = slot.rotY;

    const pedestal = createItemTable(beamMat, theme.tableTop, theme.cloth);
    tableGroup.add(pedestal);

    const builder = DEFAULT_ITEM_MAP[itemType.key] || buildBookStack;
    const itemMesh = builder();
    itemMesh.position.y = 0.96;
    tableGroup.add(itemMesh);

    const fx = decorateItemState(itemMesh, mod.status, glowTex, lowDetail);
    enableShadows(tableGroup);

    const stateLabel =
      mod.status === 'done'
        ? 'Sparkling · Done'
        : mod.status === 'in_progress'
          ? 'Softly glowing · In progress'
          : 'Resting · Not started';

    const info = {
      id: `mod:${mod.id}`,
      slotIndex: i,
      kind: mod.status,
      unitId: mod.unitId,
      unitStatus: mod.status,
      itemKindLabel: itemType.label,
      title: mod.title,
      badge: `${itemType.label} · ${stateLabel}`,
      description:
        mod.status === 'done'
          ? `Sparkling brightly! You finished "${mod.title}" in ${subjectName}.`
          : mod.status === 'in_progress'
            ? `Softly glowing while you work on "${mod.title}". Keep going at your own cosy pace!`
            : `Resting peacefully and waiting whenever you're ready to open "${mod.title}".`,
    };
    tagInteractive(tableGroup, info);

    root.add(tableGroup);
    pickables.push(tableGroup);
    itemEntries.push({ fx, itemMesh, info });
    labelAnchors.push({
      id: info.id,
      slotIndex: i,
      title: mod.title,
      itemLabel: itemType.label,
      status: mod.status,
      info,
      worldPos: new THREE.Vector3(slot.x, 2.08, slot.z),
    });
  }

  return {
    group: root,
    residentCat,
    pickables,
    labelAnchors,
    animate(t) {
      residentCat.animate(t);
      visitorCat.animate(t + 0.8, false, false);
      itemEntries.forEach(({ fx, itemMesh }, idx) => {
        if (fx.status === 'in_progress') {
          const pulse = 0.4 + Math.sin(t * 2.5 + idx) * 0.16;
          if (fx.glowHalo) fx.glowHalo.material.opacity = pulse;
          if (fx.ring) fx.ring.material.opacity = 0.45 + Math.sin(t * 2.5 + idx) * 0.2;
          if (fx.light) fx.light.intensity = 1.25 + Math.sin(t * 2.5 + idx) * 0.35;
        } else if (fx.status === 'done') {
          const pulse = 0.65 + Math.sin(t * 2.8 + idx) * 0.15;
          if (fx.glowHalo) fx.glowHalo.material.opacity = pulse;
          itemMesh.position.y = 0.96 + Math.sin(t * 1.9 + idx) * 0.02;
          fx.stars.forEach((star, si) => {
            const ang = star.userData.orbitAngle + t * 1.15;
            star.position.set(
              Math.cos(ang) * 0.52,
              star.userData.baseY + Math.sin(t * 3.1 + si * 1.7) * 0.14,
              Math.sin(ang) * 0.52
            );
            star.rotation.y = t * 2.2;
            const tw = 0.65 + Math.sin(t * 4.5 + si * 2.1) * 0.35;
            star.scale.setScalar(tw);
          });
        }
      });
    },
  };
}
