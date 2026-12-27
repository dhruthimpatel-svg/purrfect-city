/**
 * Interactive 3D K-Drama Bookstore Engine!
 * Cozy cat-run indie bookshop with bespoke original procedural book covers
 * drawn offline onto CanvasTexture (zero external images, zero scores/timers).
 * Books stand angled forward so every illustrated cover is easy to admire & click.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { getBookThemeMeta } from './bookData.js';
import { createPlayerPinkCat } from './playerCat.js';
import { createPlasterTexture, createWoodTexture } from './textures.js';

function drawWrappedTitle(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  const startY = y - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((ln, i) => {
    ctx.fillText(ln, x, startY + i * lineHeight);
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, cx, cy, size, fill) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.45);
  ctx.bezierCurveTo(cx - size, cy - size * 0.15, cx - size * 0.65, cy - size, cx, cy - size * 0.35);
  ctx.bezierCurveTo(cx + size * 0.65, cy - size, cx + size, cy - size * 0.15, cx, cy + size * 0.45);
  ctx.fill();
  ctx.restore();
}

function drawStar(ctx, cx, cy, r, fill) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.35;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw an original, cozy storybook cover onto a 320×448 canvas.
 * Reused identically for both the 3D book mesh AND the popup card preview!
 */
export function createBookCoverCanvas(book) {
  const W = 320;
  const H = 448;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const meta = getBookThemeMeta(book.coverTheme);

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  if (book.coverTheme === 'cloy') {
    grad.addColorStop(0, '#223659');
    grad.addColorStop(0.55, '#46618c');
    grad.addColorStop(1, '#e8a2b2');
  } else if (book.coverTheme === 'woo') {
    grad.addColorStop(0, '#2c6882');
    grad.addColorStop(0.6, '#509db8');
    grad.addColorStop(1, '#b8e3e6');
  } else if (book.coverTheme === 'tangerine') {
    grad.addColorStop(0, '#f7be72');
    grad.addColorStop(0.55, '#ee9248');
    grad.addColorStop(1, '#5ca19e');
  } else if (book.coverTheme === 'runner') {
    grad.addColorStop(0, '#9687c7');
    grad.addColorStop(0.5, '#e8a2bf');
    grad.addColorStop(1, '#ffdda6');
  } else if (book.coverTheme === 'samdalri') {
    grad.addColorStop(0, '#8ad3d6');
    grad.addColorStop(0.55, '#59b0ad');
    grad.addColorStop(1, '#f4e4c4');
  } else if (book.coverTheme === 'sunshine') {
    grad.addColorStop(0, '#fae08c');
    grad.addColorStop(0.55, '#f2b866');
    grad.addColorStop(1, '#fff0cc');
  } else if (book.coverTheme === 'yumi') {
    grad.addColorStop(0, '#f7adc0');
    grad.addColorStop(0.6, '#df7995');
    grad.addColorStop(1, '#ffd9c8');
  } else if (book.coverTheme === 'bof') {
    grad.addColorStop(0, '#51376b');
    grad.addColorStop(0.58, '#8a62a8');
    grad.addColorStop(1, '#f2b8cd');
  } else {
    grad.addColorStop(0, meta.bg);
    grad.addColorStop(1, '#f5e6d2');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative inner gold-cream border
  ctx.strokeStyle = 'rgba(255, 246, 224, 0.72)';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 16, 16, W - 32, H - 32, 14);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 246, 224, 0.35)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 24, 24, W - 48, H - 48, 10);
  ctx.stroke();

  // --- Original bespoke illustration per theme ---
  const t = book.coverTheme;
  if (t === 'cloy') {
    // Twinkling alpine stars
    [[62, 68, 7], [248, 86, 8], [110, 108, 5], [218, 58, 5], [268, 152, 6]].forEach(([sx, sy, sr]) =>
      drawStar(ctx, sx, sy, sr, '#fff6d8')
    );
    // Snowy peaks
    ctx.fillStyle = '#334d70';
    ctx.beginPath();
    ctx.moveTo(20, 315);
    ctx.lineTo(100, 198);
    ctx.lineTo(175, 290);
    ctx.lineTo(240, 212);
    ctx.lineTo(300, 315);
    ctx.closePath();
    ctx.fill();
    // Snow caps
    ctx.fillStyle = 'rgba(255,248,252,0.88)';
    ctx.beginPath();
    ctx.moveTo(100, 198);
    ctx.lineTo(74, 236);
    ctx.lineTo(96, 228);
    ctx.lineTo(118, 240);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(240, 212);
    ctx.lineTo(219, 242);
    ctx.lineTo(238, 235);
    ctx.lineTo(259, 244);
    ctx.closePath();
    ctx.fill();
    // Cute pink paraglider canopy floating in twilight sky
    ctx.strokeStyle = 'rgba(255,245,245,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(126, 130);
    ctx.lineTo(156, 174);
    ctx.moveTo(192, 130);
    ctx.lineTo(164, 174);
    ctx.stroke();
    ctx.fillStyle = '#f9b7c8';
    ctx.beginPath();
    ctx.arc(160, 132, 36, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff0f5';
    ctx.beginPath();
    ctx.arc(160, 132, 18, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    drawHeart(ctx, 160, 178, 7, '#ffd2de');
    // Warm cottage light at bottom hill
    ctx.fillStyle = '#ffe59c';
    ctx.fillRect(150, 278, 16, 14);
  } else if (t === 'woo') {
    // Sparkling stars & crescent
    [[64, 72, 7], [250, 74, 9], [190, 108, 6], [85, 135, 5]].forEach(([sx, sy, sr]) =>
      drawStar(ctx, sx, sy, sr, '#fff6d4')
    );
    // Whimsical pastel whale arching upward
    ctx.save();
    ctx.translate(162, 198);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#eaf6fb';
    ctx.beginPath();
    ctx.ellipse(0, 0, 74, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail fluke
    ctx.beginPath();
    ctx.moveTo(64, -4);
    ctx.quadraticCurveTo(96, -34, 102, -48);
    ctx.quadraticCurveTo(86, -12, 82, 4);
    ctx.quadraticCurveTo(94, 24, 100, 42);
    ctx.quadraticCurveTo(78, 22, 62, 10);
    ctx.closePath();
    ctx.fill();
    // Underbelly
    ctx.fillStyle = '#b4dce8';
    ctx.beginPath();
    ctx.ellipse(-8, 16, 52, 17, 0.08, 0, Math.PI);
    ctx.fill();
    // Gentle smiling eye
    ctx.fillStyle = '#2d4f63';
    ctx.beginPath();
    ctx.arc(-40, -2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2d4f63';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-50, 12, 12, 0.1, 1.3);
    ctx.stroke();
    // Water spout hearts/bubbles
    ctx.fillStyle = '#fff9ee';
    ctx.beginPath();
    ctx.arc(-32, -48, 7, 0, Math.PI * 2);
    ctx.arc(-16, -60, 5, 0, Math.PI * 2);
    ctx.arc(-44, -64, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Soft rolling waves
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(16, 266);
    ctx.quadraticCurveTo(90, 242, 160, 266);
    ctx.quadraticCurveTo(230, 290, 304, 262);
    ctx.lineTo(304, 300);
    ctx.lineTo(16, 300);
    ctx.closePath();
    ctx.fill();
  } else if (t === 'tangerine') {
    // Sea horizon
    ctx.fillStyle = '#6db8b0';
    ctx.fillRect(16, 248, W - 32, 62);
    ctx.fillStyle = 'rgba(255,250,224,0.4)';
    ctx.beginPath();
    ctx.ellipse(160, 264, 86, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lush Jeju tangerine cluster
    const drawOrange = (ox, oy, r) => {
      ctx.fillStyle = '#ff8b2d';
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb563';
      ctx.beginPath();
      ctx.arc(ox - r * 0.28, oy - r * 0.28, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
      // Tiny dimples
      ctx.fillStyle = 'rgba(180,72,12,0.22)';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(ox + Math.cos(i * 1.1) * r * 0.5, oy + Math.sin(i * 1.2) * r * 0.45, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    // Branch & leaves
    ctx.strokeStyle = '#5c4028';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(86, 108);
    ctx.quadraticCurveTo(160, 96, 240, 128);
    ctx.stroke();
    ctx.fillStyle = '#4e9158';
    ctx.beginPath();
    ctx.ellipse(115, 118, 28, 12, -0.5, 0, Math.PI * 2);
    ctx.ellipse(210, 126, 30, 13, 0.45, 0, Math.PI * 2);
    ctx.ellipse(158, 92, 24, 11, -0.15, 0, Math.PI * 2);
    ctx.fill();
    drawOrange(128, 178, 42);
    drawOrange(196, 192, 34);
    drawOrange(168, 144, 24);
  } else if (t === 'runner') {
    // Soft falling cherry petals
    ctx.fillStyle = 'rgba(255, 242, 247, 0.85)';
    [[74, 88], [244, 96], [220, 195], [82, 212], [116, 68], [202, 74]].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.ellipse(px, py, 8, 5, px * 0.04, 0, Math.PI * 2);
      ctx.fill();
    });
    // Iconic bright yellow umbrella
    ctx.strokeStyle = '#6b4d3e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(160, 120);
    ctx.lineTo(160, 250);
    ctx.arc(146, 250, 14, 0, Math.PI, false);
    ctx.stroke();
    ctx.fillStyle = '#ffe05d';
    ctx.beginPath();
    ctx.arc(160, 176, 76, Math.PI, 0, false);
    ctx.quadraticCurveTo(212, 162, 188, 176);
    ctx.quadraticCurveTo(160, 162, 132, 176);
    ctx.quadraticCurveTo(108, 162, 84, 176);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3ad';
    ctx.beginPath();
    ctx.arc(138, 144, 24, Math.PI, Math.PI * 1.65);
    ctx.fill();
    drawStar(ctx, 160, 82, 12, '#fff5b8');
  } else if (t === 'samdalri') {
    // Puffy white clouds
    ctx.fillStyle = 'rgba(255,252,244,0.88)';
    [[86, 94, 22], [108, 86, 28], [134, 96, 20], [218, 114, 18], [238, 108, 22]].forEach(([cx, cy, r]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    });
    // Coastal island & cute striped lighthouse
    ctx.fillStyle = '#5a946b';
    ctx.beginPath();
    ctx.ellipse(160, 244, 95, 32, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.moveTo(140, 232);
    ctx.lineTo(148, 134);
    ctx.lineTo(172, 134);
    ctx.lineTo(180, 232);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e06f6b';
    ctx.fillRect(144, 170, 32, 22);
    ctx.beginPath();
    ctx.moveTo(140, 134);
    ctx.lineTo(160, 112);
    ctx.lineTo(180, 134);
    ctx.closePath();
    ctx.fill();
    // Little waves
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(32, 266);
    ctx.quadraticCurveTo(96, 250, 160, 266);
    ctx.quadraticCurveTo(224, 282, 288, 264);
    ctx.stroke();
    // Seagulls
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    [[96, 152], [228, 158]].forEach(([gx, gy]) => {
      ctx.beginPath();
      ctx.arc(gx - 8, gy, 8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.arc(gx + 8, gy, 8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    });
  } else if (t === 'sunshine') {
    // Soft rainbow arc behind sun
    ['#f59da8', '#ffd980', '#96dbb4', '#9bc8f0'].forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(160, 236, 98 - i * 11, Math.PI, 0);
      ctx.stroke();
    });
    // Cheerful golden sun
    ctx.fillStyle = '#fff5b8';
    ctx.beginPath();
    ctx.arc(160, 198, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffcb47';
    ctx.beginPath();
    ctx.arc(160, 198, 36, 0, Math.PI * 2);
    ctx.fill();
    // Cozy pastel clouds
    ctx.fillStyle = '#fffdf8';
    [[98, 234, 24], [126, 238, 20], [198, 238, 22], [224, 232, 26]].forEach(([cx, cy, r]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    });
    drawStar(ctx, 84, 96, 8, '#fff7cc');
    drawStar(ctx, 238, 92, 9, '#fff7cc');
  } else if (t === 'yumi') {
    // Bouncy cute pastel cell bubbles!
    const drawCell = (cx, cy, r, fill, cheek) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a2f3c';
      ctx.beginPath();
      ctx.arc(cx - r * 0.28, cy - r * 0.08, 3.6, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.28, cy - r * 0.08, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cheek;
      ctx.beginPath();
      ctx.arc(cx - r * 0.45, cy + r * 0.14, 5, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.45, cy + r * 0.14, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4a2f3c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.1, 7, 0.2, Math.PI - 0.2);
      ctx.stroke();
    };
    drawCell(160, 152, 40, '#ffe49e', '#ffb5c4');
    drawCell(98, 212, 30, '#a6dfcb', '#ffc2d0');
    drawCell(222, 212, 30, '#b8cbf7', '#ffc2d0');
    drawHeart(ctx, 160, 234, 18, '#ffeff5');
    drawStar(ctx, 88, 96, 8, '#fff2c2');
    drawStar(ctx, 232, 96, 7, '#fff2c2');
  } else if (t === 'bof') {
    // Golden crown silhouette + blossoms
    ctx.fillStyle = '#f8d778';
    ctx.beginPath();
    ctx.moveTo(116, 154);
    ctx.lineTo(126, 106);
    ctx.lineTo(148, 134);
    ctx.lineTo(160, 96);
    ctx.lineTo(172, 134);
    ctx.lineTo(194, 106);
    ctx.lineTo(204, 154);
    ctx.closePath();
    ctx.fill();
    // Blossoms cluster
    const drawFlower = (fx, fy, r, pet) => {
      ctx.fillStyle = pet;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe58f';
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    };
    drawFlower(114, 212, 16, '#ffd2e1');
    drawFlower(204, 206, 18, '#ffe6ee');
    drawFlower(160, 236, 14, '#f7b2c8');
    drawStar(ctx, 76, 84, 7, '#ffe89e');
    drawStar(ctx, 248, 100, 8, '#ffe89e');
  } else {
    // Custom added book: cute glowing moon, stars, and paw motif
    ctx.fillStyle = 'rgba(255,248,225,0.92)';
    ctx.beginPath();
    ctx.arc(160, 174, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = meta.bg;
    ctx.beginPath();
    ctx.arc(180, 164, 40, 0, Math.PI * 2);
    ctx.fill();
    drawStar(ctx, 114, 118, 9, '#ffe89e');
    drawStar(ctx, 224, 112, 7, '#fff4cf');
    drawHeart(ctx, 160, 242, 16, meta.accent);
  }

  // Translucent dark-warm title banner near the bottom for crisp readability on EVERY cover
  ctx.fillStyle = 'rgba(46, 30, 26, 0.62)';
  drawRoundedRect(ctx, 26, 300, W - 52, 116, 14);
  ctx.fill();

  ctx.fillStyle = '#fffaf0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = book.title.length > 22 ? 22 : book.title.length > 14 ? 25 : 29;
  ctx.font = `700 ${fontSize}px Fredoka, system-ui, sans-serif`;
  drawWrappedTitle(ctx, book.title, W / 2, 358, W - 76, fontSize + 7);

  // Subtle status badge dot on bottom-right corner
  const badgeColor =
    book.status === 'watched' ? '#6ac283' : book.status === 'watching' ? '#f5b942' : '#d8c5b0';
  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.arc(W - 44, 44, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fffaf0';
  ctx.lineWidth = 3;
  ctx.stroke();

  return canvas;
}

export function createBookstoreEngine({
  hostEl,
  books = [],
  lowDetail = false,
  reducedMotion = false,
  onSelectBook,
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
  renderer.toneMappingExposure = 1.1;
  hostEl.innerHTML = '';
  hostEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6ecdc);
  scene.fog = new THREE.FogExp2(0xf6ecdc, 0.022);

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 60);
  camera.position.set(0.0, 2.72, 6.2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0.0, 1.95, -2.1);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3.2;
  controls.maxDistance = 9.5;
  controls.minPolarAngle = Math.PI * 0.2;
  controls.maxPolarAngle = Math.PI * 0.5;
  controls.update();

  // Warm indie bookshop lighting
  scene.add(new THREE.HemisphereLight(0xfff3de, 0x87674c, 1.38));
  const sun = new THREE.DirectionalLight(0xffdfb0, 1.55);
  sun.position.set(-4.2, 6.4, 5.2);
  sun.castShadow = !lowDetail;
  scene.add(sun);

  const readingLampLight = new THREE.PointLight(0xffd28a, 1.2, 10, 1.6);
  readingLampLight.position.set(0, 3.8, -1.6);
  scene.add(readingLampLight);

  // Enclosed cozy cream & sage bookshop room
  const floorTex = createWoodTexture('#b88b5e', '#7e5936', 8);
  floorTex.repeat.set(4, 3);
  const wallMat = new THREE.MeshStandardMaterial({
    map: createPlasterTexture(),
    color: 0xf7eee0,
    roughness: 0.92,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#966944', '#634329', 3),
    roughness: 0.78,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#785234', '#4f3520', 3),
    roughness: 0.82,
  });

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.24, 12),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.84 })
  );
  floor.position.y = -0.12;
  floor.receiveShadow = true;
  scene.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 0.36), wallMat);
  backWall.position.set(0, 3.5, -3.6);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 7, 12), wallMat);
  leftWall.position.set(-7.8, 3.5, 2.2);
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 7, 12), wallMat);
  rightWall.position.set(7.8, 3.5, 2.2);
  scene.add(rightWall);

  // Soft sage-mint wainscot paneling along lower wall
  const sageMat = new THREE.MeshStandardMaterial({ color: 0xcfe0d2, roughness: 0.88 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfff8ed, roughness: 0.7 });
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(15.6, 1.05, 0.08), sageMat);
  wainscot.position.set(0, 0.525, -3.38);
  scene.add(wainscot);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.1, 0.14), trimMat);
  rail.position.set(0, 1.08, -3.35);
  scene.add(rail);

  // Braided pastel round rug in the foreground
  const rugColors = [0xe8b8c4, 0xf7e6c8, 0xbcd8cc, 0xd8c8ed];
  rugColors.forEach((col, i) => {
    const r = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3 - i * 0.45, 2.3 - i * 0.45, 0.035 + i * 0.004, 36),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.94 })
    );
    r.position.set(0, 0.015, 0.25);
    r.receiveShadow = true;
    scene.add(r);
  });

  // Fairy lights tucked cleanly along the bookcase top crown (never crossing the covers!)
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.36, 4.38, -2.26),
    new THREE.Vector3(-1.15, 4.18, -2.24),
    new THREE.Vector3(1.15, 4.18, -2.24),
    new THREE.Vector3(3.36, 4.38, -2.26),
  ]);
  const cord = new THREE.Mesh(
    new THREE.TubeGeometry(cordCurve, 28, 0.018, 6, false),
    new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.85 })
  );
  scene.add(cord);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d4,
    emissive: 0xffc864,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  for (let i = 0; i < 11; i++) {
    const pt = cordCurve.getPoint((i + 0.5) / 11);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), bulbMat);
    bulb.position.set(pt.x, pt.y - 0.08, pt.z);
    scene.add(bulb);
  }

  // Tall wooden bookcase frame + dynamic shelves
  const caseBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.2, 0.14), darkWoodMat);
  caseBack.position.set(0, 2.1, -3.22);
  caseBack.receiveShadow = true;
  scene.add(caseBack);

  for (const sx of [-3.34, 3.34]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.35, 0.92), woodMat);
    side.position.set(sx, 2.15, -2.8);
    side.castShadow = true;
    side.receiveShadow = true;
    scene.add(side);
  }
  const caseTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 1.06), woodMat);
  caseTop.position.set(0, 4.28, -2.76);
  caseTop.castShadow = true;
  scene.add(caseTop);

  // Decorative potted succulent & teacup on the lower right beside the shelf
  const makePlant = (x, z, scale = 1) => {
    const pg = new THREE.Group();
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.18, 0.34, 14),
      new THREE.MeshStandardMaterial({ color: 0xd98a6c, roughness: 0.78 })
    );
    pot.position.y = 0.17;
    pg.add(pot);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x73a877, roughness: 0.7 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), leafMat);
      leaf.scale.set(0.75, 1.25, 0.5);
      leaf.position.set(Math.cos(a) * 0.12, 0.38, Math.sin(a) * 0.12);
      leaf.rotation.z = -Math.cos(a) * 0.45;
      pg.add(leaf);
    }
    pg.position.set(x, 0, z);
    pg.scale.setScalar(scale);
    scene.add(pg);
  };
  makePlant(3.95, -2.35, 1.35);
  makePlant(-3.95, -2.35, 1.15);

  // Dynamic group holding shelves + interactive K-drama books
  const shelfGroup = new THREE.Group();
  scene.add(shelfGroup);
  const clickableMeshes = [];
  const bookEntryMap = new Map();
  let hoveredBookId = null;

  function disposeShelf() {
    for (const entry of bookEntryMap.values()) {
      entry.coverTex?.dispose();
    }
    bookEntryMap.clear();
    clickableMeshes.length = 0;
    while (shelfGroup.children.length > 0) shelfGroup.remove(shelfGroup.children[0]);
  }

  function rebuildBooks(nextBooks) {
    disposeShelf();
    const list = Array.isArray(nextBooks) ? nextBooks : [];

    // 3 shelves max comfortably in frame: 4 books/shelf up to 12, or wider packing if >12
    const rows = [
      { y: 2.86, items: [] },
      { y: 1.56, items: [] },
      { y: 0.28, items: [] },
    ];
    const perRow = Math.max(4, Math.ceil(list.length / 3));
    list.forEach((b, idx) => {
      const rIdx = Math.min(2, Math.floor(idx / perRow));
      rows[rIdx].items.push(b);
    });

    // Always draw all 3 wooden shelf planks
    rows.forEach((row) => {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.12, 0.88), woodMat);
      plank.position.set(0, row.y, -2.8);
      plank.receiveShadow = true;
      plank.castShadow = true;
      shelfGroup.add(plank);
    });

    // Cute cozy props on row 3 only if it's empty of books
    if (rows[2].items.length === 0) {
      const stackColors = [0xd4b6e0, 0xf2c2a2, 0xb5d6be];
      stackColors.forEach((c, i) => {
        const sb = new THREE.Mesh(
          new THREE.BoxGeometry(0.92, 0.14, 0.56),
          new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 })
        );
        sb.position.set(-1.75, 0.41 + i * 0.14, -2.76);
        sb.rotation.y = (i - 1) * 0.12;
        shelfGroup.add(sb);
      });
      const teapot = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0xf6c2d0, roughness: 0.35 })
      );
      teapot.position.set(0, 0.56, -2.74);
      shelfGroup.add(teapot);
      const mug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.1, 0.2, 12),
        new THREE.MeshStandardMaterial({ color: 0xfff5e6, roughness: 0.4 })
      );
      mug.position.set(1.65, 0.44, -2.72);
      shelfGroup.add(mug);
      const yarnBall = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0xffd888, roughness: 0.9 })
      );
      yarnBall.position.set(2.2, 0.55, -2.7);
      shelfGroup.add(yarnBall);
    }

    // Place each book angled proudly facing forward
    rows.forEach((row) => {
      const count = row.items.length;
      if (count === 0) return;
      const span = Math.min(5.2, Math.max(0, (count - 1) * 1.48));
      const bookScale = count > 5 ? Math.max(0.68, 4 / count) : 1;

      row.items.forEach((book, idx) => {
        const x = count === 1 ? 0 : -span / 2 + (idx / (count - 1)) * span;
        const canvas = createBookCoverCanvas(book);
        const coverTex = new THREE.CanvasTexture(canvas);
        coverTex.colorSpace = THREE.SRGBColorSpace;
        coverTex.needsUpdate = true;

        const meta = getBookThemeMeta(book.coverTheme);
        const spineMat = new THREE.MeshStandardMaterial({
          color: meta.bg,
          roughness: 0.72,
        });
        const pageMat = new THREE.MeshStandardMaterial({ color: 0xfff6e5, roughness: 0.9 });
        const frontMat = new THREE.MeshStandardMaterial({
          map: coverTex,
          roughness: 0.55,
          emissive: book.status === 'watching' ? new THREE.Color(0xffc864) : book.status === 'watched' ? new THREE.Color(0x6ec98a) : new THREE.Color(0x000000),
          emissiveIntensity: book.status === 'watching' ? 0.14 : book.status === 'watched' ? 0.1 : 0,
        });

        const bw = 0.78 * bookScale;
        const bh = 1.08 * bookScale;
        const bd = 0.12 * bookScale;

        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(bw, bh, bd),
          [pageMat, spineMat, pageMat, pageMat, frontMat, spineMat]
        );
        mesh.position.set(x, row.y + 0.06 + bh / 2, -2.76);
        mesh.rotation.x = -0.14;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData = { bookId: book.id };

        // Status gem tag resting on shelf right in front of each book
        const tagColor =
          book.status === 'watched' ? 0x5eb878 : book.status === 'watching' ? 0xf2b938 : 0xdccbb6;
        const tag = new THREE.Mesh(
          new THREE.BoxGeometry(0.46 * bookScale, 0.05, 0.11),
          new THREE.MeshStandardMaterial({
            color: tagColor,
            emissive: book.status === 'watching' ? 0xf2b938 : book.status === 'watched' ? 0x5eb878 : 0x000000,
            emissiveIntensity: book.status === 'to_watch' ? 0 : 0.25,
            roughness: 0.45,
          })
        );
        tag.position.set(x, row.y + 0.085, -2.52);

        shelfGroup.add(mesh);
        shelfGroup.add(tag);
        clickableMeshes.push(mesh);
        bookEntryMap.set(book.id, {
          mesh,
          baseZ: mesh.position.z,
          baseY: mesh.position.y,
          coverTex,
          book,
        });
      });
    });
  }
  rebuildBooks(books);

  // Cute visiting spec-free pink cat perched neatly on the rug (clear of the bottom chips!)
  const myCat = createPlayerPinkCat();
  myCat.setHaloVisible(false);
  myCat.group.position.set(-2.35, 0.02, -0.58);
  myCat.group.rotation.y = 0.72;
  myCat.group.scale.setScalar(1.06);
  scene.add(myCat.group);

  // Pointer hover + click raycasting
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = null;

  function pickBook(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    return hits.length > 0 ? hits[0].object.userData.bookId : null;
  }

  const onPointerMove = (e) => {
    const hitId = pickBook(e.clientX, e.clientY);
    hoveredBookId = hitId;
    renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
  };
  const onPointerDown = (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    if (!pointerDownPos) return;
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    pointerDownPos = null;
    if (Math.hypot(dx, dy) > 8) return;
    const hitId = pickBook(e.clientX, e.clientY);
    if (hitId && typeof onSelectBook === 'function') {
      onSelectBook(hitId);
    }
  };

  renderer.domElement.addEventListener('pointermove', onPointerMove);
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
    if (!isReducedMotion) {
      simTime += dt;
      myCat.animate(simTime, false, false);
    }
    // Gentle hover pull-out animation for books
    for (const [id, entry] of bookEntryMap.entries()) {
      const targetZ = id === hoveredBookId ? entry.baseZ + 0.24 : entry.baseZ;
      const targetY = id === hoveredBookId ? entry.baseY + 0.06 : entry.baseY;
      entry.mesh.position.z += (targetZ - entry.mesh.position.z) * (isReducedMotion ? 1 : 0.16);
      entry.mesh.position.y += (targetY - entry.mesh.position.y) * (isReducedMotion ? 1 : 0.16);
    }

    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }
  tick();

  return {
    setBooks: rebuildBooks,
    setReducedMotion(val) {
      isReducedMotion = Boolean(val);
    },
    dispose() {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      disposeShelf();
      controls.dispose();
      renderer.dispose();
      hostEl.innerHTML = '';
    },
  };
}
