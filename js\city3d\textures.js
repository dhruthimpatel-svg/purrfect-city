/**
 * Procedural offline CanvasTexture generators for a warm, hand-painted
 * storybook look — zero external images or downloads.
 */

import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, isColor = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Warm cream stucco plaster with subtle painterly mottling.
 */
export function createPlasterTexture() {
  const { canvas, ctx } = makeCanvas(256);
  const rand = mulberry32(101);
  ctx.fillStyle = '#f3e5cb';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 8 + rand() * 24;
    const tint = rand() > 0.5 ? 'rgba(232, 210, 178, 0.16)' : 'rgba(255, 248, 232, 0.18)';
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 900; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(182, 152, 120, 0.1)' : 'rgba(255, 252, 240, 0.12)';
    ctx.fillRect(x, y, 2, 2);
  }

  return finalizeTexture(canvas, { repeatX: 1, repeatY: 1 });
}

/**
 * Warm storybook cobblestone texture (both colour map and bump map).
 */
export function createCobblestoneTextures(repeatX = 3, repeatY = 3) {
  const size = 256;
  const col = makeCanvas(size);
  const bump = makeCanvas(size);
  const rand = mulberry32(202);

  // Warm earthy mortar
  col.ctx.fillStyle = '#8b7968';
  col.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#303030';
  bump.ctx.fillRect(0, 0, size, size);

  const stonePalette = ['#cbb69d', '#bfa78e', '#d6c4ab', '#b49f8a', '#c9ae97', '#b9ad9e'];
  const rows = 8;
  const rowH = size / rows;

  for (let r = 0; r < rows; r++) {
    const cols = 6;
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.48);
    for (let c = -1; c <= cols; c++) {
      const jitterX = (rand() - 0.5) * 6;
      const jitterY = (rand() - 0.5) * 3;
      const w = colW - 5 - rand() * 3;
      const h = rowH - 5 - rand() * 2;
      const x = c * colW + offset + 2.5 + jitterX;
      const y = r * rowH + 2.5 + jitterY;
      const rad = 5 + rand() * 4;

      const baseCol = stonePalette[Math.floor(rand() * stonePalette.length)];
      col.ctx.fillStyle = baseCol;
      col.ctx.beginPath();
      col.ctx.roundRect(x, y, w, h, rad);
      col.ctx.fill();

      // Sunlit top highlight
      col.ctx.fillStyle = 'rgba(255, 246, 224, 0.22)';
      col.ctx.beginPath();
      col.ctx.roundRect(x + 2, y + 2, w - 4, h * 0.42, rad * 0.6);
      col.ctx.fill();

      // Subtle shade bottom
      col.ctx.fillStyle = 'rgba(84, 65, 52, 0.16)';
      col.ctx.beginPath();
      col.ctx.roundRect(x + 1, y + h * 0.62, w - 2, h * 0.36, rad * 0.5);
      col.ctx.fill();

      // Bump height
      const bVal = 175 + Math.floor(rand() * 55);
      bump.ctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bump.ctx.beginPath();
      bump.ctx.roundRect(x, y, w, h, rad);
      bump.ctx.fill();
    }
  }

  return {
    map: finalizeTexture(col.canvas, { repeatX, repeatY, isColor: true }),
    bumpMap: finalizeTexture(bump.canvas, { repeatX, repeatY, isColor: false }),
  };
}

/**
 * Warm oak wood grain texture for doors, shutters, fences, and beams.
 */
export function createWoodTexture(baseHex = '#8d6245', grainHex = '#6c4730', planks = 4) {
  const { canvas, ctx } = makeCanvas(256);
  const rand = mulberry32(303 + planks);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle grain streaks
  for (let i = 0; i < 160; i++) {
    const x = rand() * 256;
    ctx.strokeStyle = rand() > 0.4 ? 'rgba(90, 56, 36, 0.14)' : 'rgba(235, 198, 152, 0.12)';
    ctx.lineWidth = 1 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + (rand() - 0.5) * 8, 85,
      x + (rand() - 0.5) * 8, 170,
      x + (rand() - 0.5) * 6, 256
    );
    ctx.stroke();
  }

  if (planks > 0) {
    const pw = 256 / planks;
    ctx.strokeStyle = grainHex;
    ctx.lineWidth = 3;
    for (let i = 1; i < planks; i++) {
      ctx.beginPath();
      ctx.moveTo(i * pw, 0);
      ctx.lineTo(i * pw, 256);
      ctx.stroke();
    }
  }

  return finalizeTexture(canvas);
}

/**
 * Painterly golden-hour meadow grass texture.
 */
export function createGrassTexture() {
  const { canvas, ctx } = makeCanvas(256);
  const rand = mulberry32(404);

  ctx.fillStyle = '#89ad62';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 650; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 6 + rand() * 22;
    ctx.fillStyle =
      rand() > 0.55
        ? 'rgba(159, 189, 102, 0.22)'
        : rand() > 0.3
          ? 'rgba(110, 145, 76, 0.18)'
          : 'rgba(182, 199, 112, 0.15)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Little painted grass blade tufts
  for (let i = 0; i < 380; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(195, 212, 118, 0.35)' : 'rgba(84, 112, 56, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 4, y - 5 - rand() * 5);
    ctx.stroke();
  }

  return finalizeTexture(canvas, { repeatX: 12, repeatY: 12 });
}

/**
 * Warm tabby/coat cat fur texture with soft stripes (parameterized & cached per palette).
 */
const furCache = new Map();
export function createTabbyFurTexture(
  baseHex = '#eba45b',
  stripeHex = '#bf662e',
  lightHex = '#ffe0b4'
) {
  const key = `${baseHex}|${stripeHex}|${lightHex}`;
  if (furCache.has(key)) return furCache.get(key);

  const { canvas, ctx } = makeCanvas(256);
  const rand = mulberry32(505 + baseHex.charCodeAt(1) * 13);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Soft under-fur wash
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = lightHex;
  for (let i = 0; i < 160; i++) {
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, 10 + rand() * 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Soft tabby stripes
  ctx.save();
  ctx.globalAlpha = 0.56;
  ctx.fillStyle = stripeHex;
  for (let y = 12; y < 256; y += 30) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(64, y + 10, 192, y - 10, 256, y);
    ctx.lineTo(256, y + 12);
    ctx.bezierCurveTo(192, y + 2, 64, y + 22, 0, y + 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const tex = finalizeTexture(canvas);
  furCache.set(key, tex);
  return tex;
}

/**
 * Cozy wound yarn ball texture.
 */
export function createYarnTexture(baseHex = '#d97c99', strandHex = '#b85b78', highlightHex = '#f5b2c5') {
  const { canvas, ctx } = makeCanvas(256);
  const rand = mulberry32(606);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 85; i++) {
    const angle = (rand() - 0.5) * Math.PI * 0.9;
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(angle);
    ctx.strokeStyle = rand() > 0.45 ? strandHex : highlightHex;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 4 + rand() * 3;
    const offset = (rand() - 0.5) * 260;
    ctx.beginPath();
    ctx.moveTo(-200, offset);
    ctx.lineTo(200, offset);
    ctx.stroke();
    ctx.restore();
  }

  return finalizeTexture(canvas);
}

/**
 * Soft radial glow sprite texture for lanterns and golden-hour dust motes.
 */
export function createGlowTexture(inner = 'rgba(255, 224, 150, 0.95)', outer = 'rgba(255, 190, 95, 0)') {
  const { canvas, ctx } = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.35, inner.replace('0.95', '0.45'));
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Sculpted stone scallop fish-scale colour + bump textures for the fountain fish!
 */
export function createFishScaleTextures() {
  const size = 256;
  const col = makeCanvas(size);
  const bump = makeCanvas(size);

  col.ctx.fillStyle = '#c4b8a6';
  col.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#404040';
  bump.ctx.fillRect(0, 0, size, size);

  const rows = 10;
  const cols = 8;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = -1; r <= rows; r++) {
    const offX = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const cx = c * cw + offX + cw * 0.5;
      const cy = r * rh + rh * 0.5;
      const rad = cw * 0.58;

      col.ctx.fillStyle = (r + c) % 2 === 0 ? '#d8ccba' : '#cfc2af';
      col.ctx.beginPath();
      col.ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      col.ctx.fill();

      col.ctx.strokeStyle = 'rgba(98, 86, 74, 0.52)';
      col.ctx.lineWidth = 2.4;
      col.ctx.beginPath();
      col.ctx.arc(cx, cy, rad - 1, 0.15 * Math.PI, 0.85 * Math.PI);
      col.ctx.stroke();

      bump.ctx.fillStyle = '#d8d8d8';
      bump.ctx.beginPath();
      bump.ctx.arc(cx, cy, rad - 2, 0, Math.PI * 2);
      bump.ctx.fill();
      bump.ctx.strokeStyle = '#303030';
      bump.ctx.lineWidth = 3;
      bump.ctx.stroke();
    }
  }

  return {
    map: finalizeTexture(col.canvas, { repeatX: 2.5, repeatY: 1.5, isColor: true }),
    bumpMap: finalizeTexture(bump.canvas, { repeatX: 2.5, repeatY: 1.5, isColor: false }),
  };
}

/**
 * Cozy striped fabric awning texture for the 4 village shops!
 */
const awningCache = new Map();
export function createStripedAwningTexture(stripeA = '#d87a6a', stripeB = '#fff5e4') {
  const key = `${stripeA}|${stripeB}`;
  if (awningCache.has(key)) return awningCache.get(key);

  const { canvas, ctx } = makeCanvas(128);
  const stripes = 8;
  const sw = 128 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(i * sw, 0, sw, 128);
  }
  const tex = finalizeTexture(canvas, { repeatX: 1, repeatY: 1 });
  awningCache.set(key, tex);
  return tex;
}
