/**
 * Unique cozy interior room themes & custom module item builders for each subject colour.
 * Zero downloaded models — every prop is built from soft rounded Three.js primitives!
 */

import * as THREE from 'three';

export const ROOM_THEMES = {
  lavender: {
    title: 'Lavender Study Loft',
    wallColor: 0xf4eff9,
    bgColor: 0xeae2f2,
    rugOuter: 0xdccce8,
    rugInner: 0xf7f1fb,
    rugCenter: 0xc2b0d9,
    tableTop: 0xe7dcf2,
    cloth: 0xfffaff,
    beamColor: 0x674f5f,
    items: [
      { key: 'books', label: 'Book Stack' },
      { key: 'yarn', label: 'Yarn Basket' },
      { key: 'lantern', label: 'Cozy Lantern' },
      { key: 'teapot', label: 'Teapot & Cup' },
      { key: 'chest', label: 'Treasure Chest' },
    ],
  },
  peach: {
    title: 'Sunlit Tea Parlour',
    wallColor: 0xfbf0e4,
    bgColor: 0xf2e2cf,
    rugOuter: 0xebcbb2,
    rugInner: 0xfff5e9,
    rugCenter: 0xf2d99d,
    tableTop: 0xedd5be,
    cloth: 0xfffaf2,
    beamColor: 0x734f38,
    items: [
      { key: 'scrolls', label: 'Scroll Stack' },
      { key: 'vase', label: 'Terracotta Vase' },
      { key: 'candles', label: 'Candle Trio' },
      { key: 'cakestand', label: 'Cake Stand' },
      { key: 'musicbox', label: 'Music Box' },
    ],
  },
  mint: {
    title: 'Botanical Conservatory',
    wallColor: 0xedf6ec,
    bgColor: 0xddebe0,
    rugOuter: 0xc3dfc4,
    rugInner: 0xf4faf3,
    rugCenter: 0x9ec7a6,
    tableTop: 0xd8e5d0,
    cloth: 0xfafff7,
    beamColor: 0x5c694e,
    items: [
      { key: 'bonsai', label: 'Potted Bonsai' },
      { key: 'terrarium', label: 'Glass Terrarium' },
      { key: 'herbs', label: 'Herb Jar Set' },
      { key: 'watering', label: 'Watering Can' },
      { key: 'birdhouse', label: 'Birdhouse' },
    ],
  },
  sky: {
    title: 'Starry Observatory',
    wallColor: 0xecf3fb,
    bgColor: 0xdde7f3,
    rugOuter: 0xc2d4e8,
    rugInner: 0xf3f7fc,
    rugCenter: 0xa4bce0,
    tableTop: 0xd9e4f0,
    cloth: 0xf8fbff,
    beamColor: 0x4b596b,
    items: [
      { key: 'globe', label: 'Brass Globe' },
      { key: 'telescope', label: 'Mini Telescope' },
      { key: 'crystal', label: 'Crystal Cluster' },
      { key: 'compass', label: 'Compass Box' },
      { key: 'snowglobe', label: 'Starry Snowglobe' },
    ],
  },
  butter: {
    title: 'Golden Attic Studio',
    wallColor: 0xfcf6e3,
    bgColor: 0xf3ead0,
    rugOuter: 0xecdba6,
    rugInner: 0xfffaf0,
    rugCenter: 0xd6c99c,
    tableTop: 0xf0e1b8,
    cloth: 0xfffdf5,
    beamColor: 0x735938,
    items: [
      { key: 'radio', label: 'Vintage Radio' },
      { key: 'clock', label: 'Pocket Clock' },
      { key: 'palette', label: 'Paint Palette' },
      { key: 'scale', label: 'Letter Scale' },
      { key: 'cookiejar', label: 'Cookie Jar' },
    ],
  },
  blush: {
    title: 'Rose Garden Salon',
    wallColor: 0xfbf0f4,
    bgColor: 0xf2dfe6,
    rugOuter: 0xebc6d3,
    rugInner: 0xfff6f9,
    rugCenter: 0xd8b8df,
    tableTop: 0xf0d6df,
    cloth: 0xfffafc,
    beamColor: 0x704e5a,
    items: [
      { key: 'perfume', label: 'Perfume Bottle' },
      { key: 'ribbon', label: 'Ribbon Spool' },
      { key: 'teatower', label: 'Teacup Tower' },
      { key: 'jewelbox', label: 'Jewel Box' },
      { key: 'paperlantern', label: 'Paper Lantern' },
    ],
  },
};

export function getRoomTheme(colourId = 'lavender') {
  return ROOM_THEMES[colourId] || ROOM_THEMES.lavender;
}

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.72, ...extra });

// --- Peach items ---
function buildScrollStack() {
  const g = new THREE.Group();
  const paper = mat(0xfff1d6, { roughness: 0.9 });
  const rib = mat(0xcf6c54, { roughness: 0.6 });
  for (const [x, y, z, r] of [[-0.14, 0.12, 0.04, 0.1], [0.16, 0.12, -0.02, -0.08], [0, 0.3, 0, 0.05]]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 12), paper);
    s.rotation.x = Math.PI / 2;
    s.rotation.z = r;
    s.position.set(x, y, z);
    g.add(s);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 6, 14), rib);
    band.position.set(x, y, z);
    g.add(band);
  }
  return g;
}
function buildVase() {
  const g = new THREE.Group();
  const clay = mat(0xcf7c58, { roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), clay);
  body.scale.set(1, 1.15, 1);
  body.position.y = 0.28;
  g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.22, 12), clay);
  neck.position.y = 0.56;
  g.add(neck);
  for (const [fx, fz, col] of [[-0.12, 0.06, 0xf7b2c4], [0.12, -0.04, 0xffe48f], [0, 0.08, 0xffffff]]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 5), mat(0x6f9959));
    stem.position.set(fx * 0.6, 0.72, fz * 0.6);
    stem.rotation.z = -fx * 1.6;
    g.add(stem);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat(col));
    bloom.position.set(fx, 0.88, fz);
    g.add(bloom);
  }
  return g;
}
function buildCandles() {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.06, 16), mat(0xe3c38c));
  plate.position.y = 0.03;
  g.add(plate);
  const wax = mat(0xfff4df, { roughness: 0.6 });
  const flame = mat(0xffdc70, { emissive: 0xffb342, emissiveIntensity: 1.4 });
  for (const [x, z, h] of [[-0.18, 0.08, 0.42], [0.06, -0.1, 0.58], [0.22, 0.12, 0.34]]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, h, 10), wax);
    c.position.set(x, h / 2 + 0.05, z);
    g.add(c);
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), flame);
    f.position.set(x, h + 0.14, z);
    g.add(f);
  }
  return g;
}
function buildCakeStand() {
  const g = new THREE.Group();
  const porcelain = mat(0xfff5e9, { roughness: 0.38 });
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.28, 12), porcelain);
  foot.position.y = 0.14;
  g.add(foot);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.06, 18), porcelain);
  plate.position.y = 0.28;
  g.add(plate);
  const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.26, 16), mat(0xf7b9ce, { roughness: 0.7 }));
  cake.position.y = 0.44;
  g.add(cake);
  const berry = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mat(0xd45b5b));
  berry.position.y = 0.62;
  g.add(berry);
  return g;
}
function buildMusicBox() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.48), mat(0xa86c4f));
  base.position.y = 0.17;
  g.add(base);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.5), mat(0xc78867));
  lid.position.set(0, 0.38, -0.02);
  g.add(lid);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12), mat(0xe6be5c, { metalness: 0.4 }));
  dial.rotation.z = Math.PI / 2;
  dial.position.set(0.34, 0.18, 0);
  g.add(dial);
  return g;
}

// --- Mint items ---
function buildBonsai() {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.22, 12), mat(0xa17456));
  pot.position.y = 0.11;
  g.add(pot);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.48, 8), mat(0x75523b));
  trunk.position.set(-0.04, 0.38, 0);
  trunk.rotation.z = -0.22;
  g.add(trunk);
  for (const [x, y, r, c] of [[-0.08, 0.68, 0.26, 0x6ea66e], [0.16, 0.58, 0.2, 0x86bd7e], [0.02, 0.82, 0.18, 0x99cf8e]]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat(c));
    leaf.scale.y = 0.72;
    leaf.position.set(x, y, 0);
    g.add(leaf);
  }
  return g;
}
function buildTerrarium() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.16, 14), mat(0x8e6b4f));
  base.position.y = 0.08;
  g.add(base);
  const moss = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mat(0x78ad6a));
  moss.scale.y = 0.55;
  moss.position.y = 0.2;
  g.add(moss);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 16, 12),
    mat(0xe2f5ee, { transparent: true, opacity: 0.45, roughness: 0.1 })
  );
  dome.position.y = 0.38;
  g.add(dome);
  return g;
}
function buildHerbJars() {
  const g = new THREE.Group();
  const colors = [0x82b87e, 0xd8b970, 0xbc9ed9];
  [-0.24, 0, 0.24].forEach((x, i) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.38, 10), mat(0xf4f9f5, { transparent: true, opacity: 0.7 }));
    jar.position.set(x, 0.19, i === 1 ? -0.1 : 0.06);
    g.add(jar);
    const herb = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 10), mat(colors[i]));
    herb.position.set(x, 0.14, i === 1 ? -0.1 : 0.06);
    g.add(herb);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 10), mat(0xb08458));
    lid.position.set(x, 0.4, i === 1 ? -0.1 : 0.06);
    g.add(lid);
  });
  return g;
}
function buildWateringCan() {
  const g = new THREE.Group();
  const tin = mat(0x7fb59d, { roughness: 0.38, metalness: 0.25 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.38, 14), tin);
  body.position.y = 0.19;
  g.add(body);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.065, 0.42, 8), tin);
  spout.position.set(0.28, 0.28, 0);
  spout.rotation.z = -0.85;
  g.add(spout);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 14, Math.PI * 1.1), tin);
  handle.position.set(-0.22, 0.22, 0);
  handle.rotation.z = Math.PI * 0.45;
  g.add(handle);
  return g;
}
function buildBirdhouse() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.4), mat(0xfff3d9));
  box.position.y = 0.24;
  g.add(box);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.28, 4), mat(0x6d9e77));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.6;
  g.add(roof);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), mat(0x473640));
  hole.position.set(0, 0.3, 0.205);
  g.add(hole);
  return g;
}

// --- Sky items ---
function buildGlobe() {
  const g = new THREE.Group();
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.18, 12), mat(0x8e6b48));
  stand.position.y = 0.09;
  g.add(stand);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 20, Math.PI), mat(0xd4ad59, { metalness: 0.4 }));
  arc.rotation.z = -Math.PI / 2;
  arc.position.y = 0.48;
  g.add(arc);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), mat(0x7aa4cf, { roughness: 0.45 }));
  ball.position.y = 0.48;
  g.add(ball);
  return g;
}
function buildTelescope() {
  const g = new THREE.Group();
  const brass = mat(0xd6b05c, { metalness: 0.45, roughness: 0.35 });
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.18, 0.36, 6), mat(0x614f45));
  leg.position.y = 0.18;
  g.add(leg);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.72, 12), brass);
  tube.position.set(0.04, 0.48, 0);
  tube.rotation.z = -1.05;
  g.add(tube);
  return g;
}
function buildCrystal() {
  const g = new THREE.Group();
  const crys = mat(0x9bc4f2, { emissive: 0x5c89c9, emissiveIntensity: 0.35, roughness: 0.2 });
  for (const [x, z, h, rz] of [[-0.14, 0.06, 0.48, 0.22], [0.02, -0.05, 0.68, -0.06], [0.18, 0.08, 0.42, -0.26]]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.11, h, 6), crys);
    c.position.set(x, h / 2, z);
    c.rotation.z = rz;
    g.add(c);
  }
  return g;
}
function buildCompassBox() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.16, 18), mat(0xc79e4a, { metalness: 0.45 }));
  box.position.y = 0.08;
  g.add(box);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.26, 16), mat(0xfff6e3));
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.165;
  g.add(face);
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.34, 4), mat(0xd45b5b));
  needle.rotation.x = -Math.PI / 2;
  needle.position.set(0, 0.18, -0.02);
  g.add(needle);
  return g;
}
function buildSnowglobe() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.18, 16), mat(0x637691));
  base.position.y = 0.09;
  g.add(base);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), mat(0xffe07d, { emissive: 0xffc84f, emissiveIntensity: 0.6 }));
  star.position.y = 0.4;
  g.add(star);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), mat(0xe3f0ff, { transparent: true, opacity: 0.45, roughness: 0.1 }));
  globe.position.y = 0.44;
  g.add(globe);
  return g;
}

// --- Butter items ---
function buildRadio() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.4, 0.34), mat(0x9e744c));
  body.position.y = 0.2;
  g.add(body);
  const grill = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.04), mat(0xf5e2b5));
  grill.position.set(-0.1, 0.2, 0.175);
  g.add(grill);
  for (const ky of [0.24, 0.14]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 10), mat(0xe6be5c));
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.2, ky, 0.18);
    g.add(knob);
  }
  return g;
}
function buildClock() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 18), mat(0xd8b154, { metalness: 0.35 }));
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.32;
  g.add(body);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), mat(0xfff9ea));
  face.position.set(0, 0.32, 0.075);
  g.add(face);
  return g;
}
function buildPalette() {
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 18), mat(0xe6c396));
  board.position.y = 0.04;
  g.add(board);
  const dots = [0xf29cb4, 0xffd97d, 0x8bc49e, 0x85b2de, 0xb99ee0];
  dots.forEach((c, i) => {
    const a = (i / dots.length) * Math.PI * 1.5;
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mat(c));
    d.scale.y = 0.5;
    d.position.set(Math.cos(a) * 0.24, 0.09, Math.sin(a) * 0.24);
    g.add(d);
  });
  return g;
}
function buildScale() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.32), mat(0x7c6142));
  base.position.y = 0.06;
  g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.46, 8), mat(0xd8b056));
  stem.position.y = 0.32;
  g.add(stem);
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.06, 14), mat(0xe5c774));
  pan.position.y = 0.56;
  g.add(pan);
  return g;
}
function buildCookieJar() {
  const g = new THREE.Group();
  const jar = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), mat(0xfff1cc, { roughness: 0.4 }));
  jar.scale.y = 1.08;
  jar.position.y = 0.28;
  g.add(jar);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.08, 14), mat(0xd4a448));
  lid.position.y = 0.58;
  g.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(0xd4a448));
  knob.position.y = 0.66;
  g.add(knob);
  return g;
}

// --- Blush items ---
function buildPerfume() {
  const g = new THREE.Group();
  const bottle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), mat(0xf4b6c8, { transparent: true, opacity: 0.78, roughness: 0.18 }));
  bottle.position.y = 0.24;
  g.add(bottle);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.18, 10), mat(0xe6be5c));
  cap.position.y = 0.52;
  g.add(cap);
  return g;
}
function buildRibbonSpool() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 14), mat(0xd9b38c));
  top.position.y = 0.42;
  g.add(top);
  const bot = top.clone();
  bot.position.y = 0.04;
  g.add(bot);
  const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 14), mat(0xe698b2));
  rib.position.y = 0.23;
  g.add(rib);
  return g;
}
function buildTeaTower() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.18 - i * 0.02, 0.14 - i * 0.01, 0.18, 12), mat(i % 2 === 0 ? 0xf7cbd9 : 0xfff5e9));
    cup.position.y = 0.09 + i * 0.18;
    g.add(cup);
  }
  return g;
}
function buildJewelBox() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.42), mat(0xe5a2b8));
  box.position.y = 0.14;
  g.add(box);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mat(0xfff0b0, { emissive: 0xffd570, emissiveIntensity: 0.45 }));
  gem.position.set(0, 0.34, 0);
  g.add(gem);
  return g;
}
function buildPaperLantern() {
  const g = new THREE.Group();
  const shade = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), mat(0xffdde8, { emissive: 0xffb3c8, emissiveIntensity: 0.55 }));
  shade.scale.y = 1.15;
  shade.position.y = 0.34;
  g.add(shade);
  return g;
}

export const EXTRA_ITEM_BUILDERS = {
  scrolls: buildScrollStack,
  vase: buildVase,
  candles: buildCandles,
  cakestand: buildCakeStand,
  musicbox: buildMusicBox,
  bonsai: buildBonsai,
  terrarium: buildTerrarium,
  herbs: buildHerbJars,
  watering: buildWateringCan,
  birdhouse: buildBirdhouse,
  globe: buildGlobe,
  telescope: buildTelescope,
  crystal: buildCrystal,
  compass: buildCompassBox,
  snowglobe: buildSnowglobe,
  radio: buildRadio,
  clock: buildClock,
  palette: buildPalette,
  scale: buildScale,
  cookiejar: buildCookieJar,
  perfume: buildPerfume,
  ribbon: buildRibbonSpool,
  teatower: buildTeaTower,
  jewelbox: buildJewelBox,
  paperlantern: buildPaperLantern,
};
