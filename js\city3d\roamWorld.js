/**
 * Lightweight Roam Mode interactive world features for Purrfect City:
 * - Fluttering pastel butterflies that scatter when chased
 * - Rollable giant yarn balls pushed playfully by the pink cat
 * - Fading dainty paw prints left behind on paths, grass & bridges
 * - Glossy rain puddles (visible when it rains!) + water splash droplets & ripples
 * - Soft offline Web Audio meow & splash sounds (respects mute toggle)
 */

import * as THREE from 'three';

let roamAudioCtx = null;
function ensureAudio() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!roamAudioCtx) roamAudioCtx = new AudioCtor();
  if (roamAudioCtx.state === 'suspended') roamAudioCtx.resume();
  return roamAudioCtx;
}

export function playSoftMeow(muted = false) {
  if (muted) return;
  try {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(490, now + 0.34);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  } catch {
    // ignore audio block errors
  }
}

export function playSoftPuddleSplash(muted = false) {
  if (muted) return;
  try {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.2;
    const size = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < size; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * 0.28));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  } catch {
    // ignore audio errors
  }
}

function createPawTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(130, 92, 86, 0.72)';
  ctx.beginPath();
  ctx.ellipse(32, 42, 13, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  [
    [16, 26],
    [27, 17],
    [39, 17],
    [49, 26],
  ].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 6.2, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRoamWorld({ scene, lowDetail = false }) {
  // --- 1. Fluttering pastel butterflies ---
  const butterflyColors = [0xffc4da, 0xffe488, 0xb8e6ff, 0xd8c2ff, 0xffd0b0, 0xc4f0cf];
  const butterflyCenters = [
    [-4.9, 1.35, -0.5],
    [4.9, 1.4, -0.6],
    [-8.5, 1.35, 4.6],
    [8.8, 1.35, 4.2],
    [-2.4, 1.5, -5.0],
    [2.6, 1.45, -4.9],
  ];
  const butterflies = [];
  const bfLimit = lowDetail ? 3 : butterflyCenters.length;
  const wingGeo = new THREE.CircleGeometry(0.14, 10);

  for (let i = 0; i < bfLimit; i++) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: butterflyColors[i % butterflyColors.length],
      side: THREE.DoubleSide,
    });
    const wL = new THREE.Mesh(wingGeo, mat);
    wL.position.x = -0.11;
    const wR = new THREE.Mesh(wingGeo, mat);
    wR.position.x = 0.11;
    g.add(wL, wR);
    g.traverse((o) => { o.raycast = () => {}; });
    const [bx, by, bz] = butterflyCenters[i];
    g.position.set(bx, by, bz);
    scene.add(g);
    butterflies.push({
      group: g,
      wL,
      wR,
      home: new THREE.Vector3(bx, by, bz),
      pos: new THREE.Vector3(bx, by, bz),
      vel: new THREE.Vector3(),
      phase: i * 1.4,
      fleeTimer: 0,
    });
  }

  // --- 2. Rain puddles around the plaza & paths ---
  const puddleSpots = [
    [-1.9, 2.3, 0.72],
    [2.3, 1.8, 0.65],
    [0.2, 4.2, 0.85],
    [-5.8, 4.9, 0.75],
    [5.6, 4.6, 0.68],
    [-3.1, -3.4, 0.62],
    [3.1, -3.2, 0.6],
  ];
  const puddles = [];
  const puddleGeo = new THREE.CircleGeometry(1, 20);
  for (const [px, pz, r] of puddleSpots) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x92cae8,
      roughness: 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const m = new THREE.Mesh(puddleGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(r, r * 0.78, 1);
    m.position.set(px, 0.075, pz);
    m.raycast = () => {};
    scene.add(m);
    puddles.push({ mesh: m, mat, x: px, z: pz, r });
  }

  // --- 3. Pooled fading paw prints ---
  const pawTex = createPawTexture();
  const pawGeo = new THREE.PlaneGeometry(0.28, 0.28);
  const maxPaws = lowDetail ? 16 : 34;
  const pawPool = [];
  let pawIdx = 0;
  let pawSide = 1;
  for (let i = 0; i < maxPaws; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: pawTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const m = new THREE.Mesh(pawGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    m.raycast = () => {};
    scene.add(m);
    pawPool.push({ mesh: m, mat, life: 0 });
  }

  // --- 4. Splash droplets & ripples ---
  const droplets = [];
  const ripples = [];
  const dropGeo = new THREE.SphereGeometry(0.06, 6, 5);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xe6f8ff, transparent: true, opacity: 0.9 });
  const ripGeo = new THREE.RingGeometry(0.14, 0.22, 18);

  function spawnSplash(x, y, z, muted = false, reducedMotion = false) {
    playSoftPuddleSplash(muted);
    if (reducedMotion) return;
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rip = new THREE.Mesh(ripGeo, rMat);
    rip.rotation.x = -Math.PI / 2;
    rip.position.set(x, y + 0.04, z);
    rip.raycast = () => {};
    scene.add(rip);
    ripples.push({ mesh: rip, mat: rMat, life: 1.0 });

    const count = lowDetail ? 6 : 10;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 0.8 + Math.random() * 1.1;
      const dm = new THREE.Mesh(dropGeo, dropMat);
      dm.position.set(x, y + 0.14, z);
      dm.raycast = () => {};
      scene.add(dm);
      droplets.push({
        mesh: dm,
        vx: Math.cos(a) * spd,
        vy: 1.8 + Math.random() * 1.3,
        vz: Math.sin(a) * spd,
        floorY: y,
        life: 0.9,
      });
    }
  }

  function leavePawPrint(x, y, z, yaw) {
    const p = pawPool[pawIdx];
    pawIdx = (pawIdx + 1) % maxPaws;
    pawSide *= -1;
    const offsetX = Math.cos(yaw) * 0.13 * pawSide;
    const offsetZ = -Math.sin(yaw) * 0.13 * pawSide;
    p.mesh.position.set(x + offsetX, y + 0.035, z + offsetZ);
    p.mesh.rotation.z = -yaw + Math.PI;
    p.mesh.visible = true;
    p.life = 1.0;
    p.mat.opacity = 0.68;
  }

  // --- 5. Rollable giant yarn balls ---
  const rollableYarns = [];
  function registerYarnBall(mesh, radius = 0.48) {
    rollableYarns.push({ mesh, r: radius, vx: 0, vz: 0 });
  }

  return {
    registerYarnBall,
    leavePawPrint,
    spawnSplash,
    puddles,
    butterflies,
    update({ dt, simTime, rainBlend, playerPos, playerJumping, muted, reducedMotion }) {
      // Fade rain puddles with weather
      for (const p of puddles) {
        p.mat.opacity = rainBlend * 0.56;
        p.mesh.visible = rainBlend > 0.03;
      }

      // Fade paw prints
      for (const p of pawPool) {
        if (p.life > 0) {
          p.life -= dt * 0.22;
          if (p.life <= 0) {
            p.life = 0;
            p.mesh.visible = false;
          } else {
            p.mat.opacity = p.life * 0.68;
          }
        }
      }

      // Animate & flee butterflies when pink cat gets close!
      if (!reducedMotion) {
        for (const bf of butterflies) {
          const dist = Math.hypot(playerPos.x - bf.pos.x, playerPos.z - bf.pos.z);
          if (dist < 2.2) {
            const dx = bf.pos.x - playerPos.x;
            const dz = bf.pos.z - playerPos.z;
            const len = Math.hypot(dx, dz) || 1;
            bf.vel.x = (dx / len) * 2.8;
            bf.vel.z = (dz / len) * 2.8;
            bf.vel.y = 0.9;
            bf.fleeTimer = 1.3;
          }
          if (bf.fleeTimer > 0) {
            bf.fleeTimer -= dt;
            bf.pos.addScaledVector(bf.vel, dt);
            bf.vel.multiplyScalar(0.95);
          } else {
            const tx = bf.home.x + Math.sin(simTime * 0.7 + bf.phase) * 1.45;
            const ty = bf.home.y + Math.sin(simTime * 1.8 + bf.phase) * 0.32;
            const tz = bf.home.z + Math.cos(simTime * 0.6 + bf.phase) * 1.35;
            bf.pos.x += (tx - bf.pos.x) * dt * 1.4;
            bf.pos.y += (ty - bf.pos.y) * dt * 1.8;
            bf.pos.z += (tz - bf.pos.z) * dt * 1.4;
          }
          bf.group.position.copy(bf.pos);
          bf.group.rotation.y = Math.atan2(bf.vel.x + 0.01, bf.vel.z + 0.01);
          const flap = Math.sin(simTime * (bf.fleeTimer > 0 ? 22 : 12) + bf.phase) * 0.78;
          bf.wL.rotation.y = flap;
          bf.wR.rotation.y = -flap;
        }
      }

      // Push & roll giant yarn balls!
      for (const y of rollableYarns) {
        const p = y.mesh.position;
        const dx = p.x - playerPos.x;
        const dz = p.z - playerPos.z;
        const d = Math.hypot(dx, dz);
        const minD = y.r + 0.52;
        if (d < minD && d > 0.001 && !playerJumping) {
          const nx = dx / d;
          const nz = dz / d;
          const push = (minD - d) * 8.5;
          y.vx += nx * push * 0.32;
          y.vz += nz * push * 0.32;
          p.x += nx * (minD - d) * 0.65;
          p.z += nz * (minD - d) * 0.65;
        }
        p.x += y.vx * dt;
        p.z += y.vz * dt;
        const spd = Math.hypot(y.vx, y.vz);
        if (spd > 0.02 && !reducedMotion) {
          const innerBall = y.mesh.children[0] || y.mesh;
          innerBall.rotation.x += y.vz * dt * 1.4;
          innerBall.rotation.z -= y.vx * dt * 1.4;
        }
        y.vx *= Math.pow(0.16, dt);
        y.vz *= Math.pow(0.16, dt);
        const r = Math.hypot(p.x, p.z);
        if (r > 15.8) {
          p.x = (p.x / r) * 15.8;
          p.z = (p.z / r) * 15.8;
          y.vx *= -0.5;
          y.vz *= -0.5;
        }
        // Gentle fountain bumper
        if (r < 2.95) {
          const safe = r < 0.01 ? 1 : r;
          p.x = (p.x / safe) * 2.95;
          p.z = (p.z / safe) * 2.95;
          y.vx *= -0.5;
          y.vz *= -0.5;
        }
      }

      // Splash ripples & droplets
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rip = ripples[i];
        rip.life -= dt * 1.4;
        if (rip.life <= 0) {
          scene.remove(rip.mesh);
          rip.mat.dispose();
          ripples.splice(i, 1);
        } else {
          rip.mesh.scale.setScalar(0.5 + (1 - rip.life) * 2.6);
          rip.mat.opacity = rip.life * 0.72;
        }
      }
      for (let i = droplets.length - 1; i >= 0; i--) {
        const dr = droplets[i];
        dr.life -= dt * 1.5;
        dr.vy -= 8.4 * dt;
        dr.mesh.position.x += dr.vx * dt;
        dr.mesh.position.y += dr.vy * dt;
        dr.mesh.position.z += dr.vz * dt;
        if (dr.life <= 0 || dr.mesh.position.y < dr.floorY) {
          scene.remove(dr.mesh);
          droplets.splice(i, 1);
        }
      }
    },
    isInPuddle(x, z) {
      for (const p of puddles) {
        if (Math.hypot(x - p.x, z - p.z) < p.r) return true;
      }
      return false;
    },
    dispose() {
      pawTex.dispose();
      for (const p of pawPool) p.mat.dispose();
      for (const pd of puddles) pd.mat.dispose();
      for (const r of ripples) r.mat.dispose();
    },
  };
}
