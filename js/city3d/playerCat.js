/**
 * Playable whimsical PINK CAT!
 * Built purely from rounded low-poly Three.js primitives + CanvasTexture stripes.
 * Features:
 * - Soft pastel-pink coat with rosy stripes, cream muzzle/chest/socks & bow collar
 * - Articulated diagonal-trot moving legs, swaying tail, ear twitch, blink & idle breathing
 * - Non-raycastable so she never blocks clicks on houses, fountain, shops, or items!
 */

import * as THREE from 'three';
import { createTabbyFurTexture } from './textures.js';

export function createPlayerPinkCat() {
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  const furTex = createTabbyFurTexture('#f4adc4', '#da84a2', '#ffd9e6');
  const furMat = new THREE.MeshStandardMaterial({ map: furTex, roughness: 0.78 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff5f8, roughness: 0.82 });
  const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xfac8d8, roughness: 0.84 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0xd96b8e, roughness: 0.5 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x3b2630, roughness: 0.16 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bowMat = new THREE.MeshStandardMaterial({ color: 0xffe08a, roughness: 0.58 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x8a72c9, roughness: 0.55 });

  // Soft pastel ring under paws so player cat is always easy to spot in the village
  const haloRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.58, 28),
    new THREE.MeshBasicMaterial({
      color: 0xffd1e0,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  haloRing.rotation.x = -Math.PI / 2;
  haloRing.position.y = 0.025;
  root.add(haloRing);

  // Plump horizontal torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.245, 0.44, 10, 16), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.37, 0);
  bodyRoot.add(torso);

  // Cream chest bib
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), creamMat);
  chest.position.set(0, 0.34, 0.25);
  bodyRoot.add(chest);

  // Cute lilac collar & sunny yellow bow tie!
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.034, 8, 18), collarMat);
  collar.rotation.x = Math.PI / 2 - 0.16;
  collar.position.set(0, 0.49, 0.22);
  bodyRoot.add(collar);

  const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), bowMat);
  bowCenter.position.set(0, 0.44, 0.42);
  bodyRoot.add(bowCenter);
  for (const side of [-1, 1]) {
    const bowWing = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.14, 6), bowMat);
    bowWing.rotation.z = side * Math.PI / 2;
    bowWing.scale.z = 0.48;
    bowWing.position.set(side * 0.085, 0.44, 0.41);
    bodyRoot.add(bowWing);
  }

  // --- Articulated legs (pivoted at shoulders/hips so they visibly walk!) ---
  const legSpecs = [
    { x: -0.14, z: 0.21, phase: 0 },            // front-left
    { x: 0.14, z: -0.21, phase: 0 },            // back-right (diagonal pair!)
    { x: 0.14, z: 0.21, phase: Math.PI },       // front-right
    { x: -0.14, z: -0.21, phase: Math.PI },     // back-left
  ];
  const legs = [];
  for (const spec of legSpecs) {
    const pivot = new THREE.Group();
    pivot.position.set(spec.x, 0.28, spec.z);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.22, 10), furMat);
    leg.position.y = -0.1;
    pivot.add(leg);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), creamMat);
    paw.scale.set(1, 0.65, 1.25);
    paw.position.set(0, -0.22, 0.025);
    pivot.add(paw);

    bodyRoot.add(pivot);
    legs.push({ pivot, phase: spec.phase });
  }

  // --- Head (no glasses/specs per user preference) ---
  const head = new THREE.Group();
  head.position.set(0, 0.64, 0.36);
  bodyRoot.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), furMat);
  skull.scale.set(1.12, 0.94, 0.98);
  head.add(skull);

  // Cream muzzle puffs
  for (const side of [-1, 1]) {
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), creamMat);
    muzzle.position.set(side * 0.065, -0.07, 0.225);
    head.add(muzzle);
  }

  // Cute upright ears with pivots
  const makeEar = (side) => {
    const p = new THREE.Group();
    p.position.set(side * 0.17, 0.19, 0.02);
    p.rotation.z = -side * 0.22;

    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.23, 10), furMat);
    outer.scale.set(1, 1, 0.65);
    outer.position.y = 0.09;
    p.add(outer);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.066, 0.145, 8), earInnerMat);
    inner.scale.set(1, 1, 0.4);
    inner.position.set(0, 0.075, 0.036);
    p.add(inner);

    head.add(p);
    return p;
  };
  const leftEar = makeEar(-1);
  const rightEar = makeEar(1);

  // Sparkly button eyes
  const eyes = [];
  for (const side of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(side * 0.11, 0.02, 0.238);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), eyeMat);
    eg.add(ball);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), shineMat);
    spark.position.set(side * 0.012, 0.016, 0.036);
    eg.add(spark);
    head.add(eg);
    eyes.push(eg);
  }

  // Tiny button nose & whiskers
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), noseMat);
  nose.scale.set(1.2, 0.85, 0.8);
  nose.position.set(0, -0.045, 0.278);
  head.add(nose);

  const whiskerMat = new THREE.MeshStandardMaterial({ color: 0x5c3c4c, roughness: 0.9 });
  for (const side of [-1, 1]) {
    for (const pitch of [-0.14, 0.14]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 5), whiskerMat);
      w.rotation.z = Math.PI / 2 + side * pitch;
      w.position.set(side * 0.23, -0.06 + pitch * 0.1, 0.2);
      head.add(w);
    }
  }

  // Expressive curled pink tail with cream tip
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.43, -0.36);
  const tCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.2, -0.22),
    new THREE.Vector3(0.03, 0.49, -0.24),
    new THREE.Vector3(0.01, 0.66, -0.08),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 14, 0.056, 8, false), furMat);
  tailPivot.add(tailMesh);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), creamMat);
  tailTip.position.set(0.01, 0.66, -0.08);
  tailPivot.add(tailTip);
  bodyRoot.add(tailPivot);

  root.scale.setScalar(1.22);

  // Enable shadows & ensure she NEVER blocks clicks on houses/fountain/shops
  root.traverse((o) => {
    if (o.isMesh && o !== haloRing) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
    o.raycast = () => {};
  });

  return {
    group: root,
    setHaloVisible(visible) {
      haloRing.visible = Boolean(visible);
    },
    /**
     * Animate the pink cat across poses: 'idle' | 'walk' | 'run' | 'jump' | 'sit' | 'stretch' | 'nap'
     * Second/third args stay backwards-compatible with older `(t, isMoving, reducedMotion)` calls!
     */
    animate(t, modeOrMoving = false, reducedMotion = false) {
      const pose =
        typeof modeOrMoving === 'string'
          ? modeOrMoving
          : modeOrMoving
          ? 'walk'
          : 'idle';

      // Reset pose offsets softly
      const resetTransforms = () => {
        torso.rotation.x = Math.PI / 2;
        torso.position.set(0, 0.37, 0);
        chest.position.set(0, 0.34, 0.25);
        collar.position.set(0, 0.49, 0.22);
        bowCenter.position.set(0, 0.44, 0.42);
        head.position.set(0, 0.64, 0.36);
        head.rotation.x = 0;
        tailPivot.position.set(0, 0.43, -0.36);
        tailPivot.rotation.x = 0;
        bodyRoot.rotation.x = 0;
        bodyRoot.position.y = 0;
        torso.scale.set(1, 1, 1);
      };

      if (reducedMotion) {
        resetTransforms();
        for (const l of legs) l.pivot.rotation.x = 0;
        tailPivot.rotation.y = 0;
        for (const e of eyes) e.scale.y = pose === 'nap' ? 0.12 : 1;
        return;
      }

      if (pose === 'walk' || pose === 'run') {
        resetTransforms();
        const isRun = pose === 'run';
        const gait = t * (isRun ? 17.5 : 11.5);
        const swing = isRun ? 0.88 : 0.56;
        for (const l of legs) {
          l.pivot.rotation.x = Math.sin(gait + l.phase) * swing;
        }
        bodyRoot.position.y = Math.abs(Math.sin(gait)) * (isRun ? 0.11 : 0.055);
        bodyRoot.rotation.x = isRun ? Math.sin(gait) * 0.12 : 0;
        head.position.y = 0.64 + Math.sin(gait * 2) * (isRun ? 0.024 : 0.014);
        head.rotation.z = Math.sin(gait) * (isRun ? 0.06 : 0.04);
        tailPivot.rotation.y = Math.sin(t * (isRun ? 8.0 : 5.2)) * 0.45;
      } else if (pose === 'jump') {
        resetTransforms();
        bodyRoot.rotation.x = -0.22;
        for (let i = 0; i < legs.length; i++) {
          legs[i].pivot.rotation.x = i % 2 === 0 ? -0.65 : 0.72;
        }
        head.position.y = 0.69;
        tailPivot.rotation.x = -0.35;
        tailPivot.rotation.y = Math.sin(t * 7) * 0.25;
      } else if (pose === 'sit') {
        resetTransforms();
        torso.rotation.x = Math.PI / 2 - 0.58;
        torso.position.set(0, 0.34, -0.05);
        bodyRoot.position.y = -0.06;
        head.position.set(0, 0.78, 0.22);
        collar.position.set(0, 0.59, 0.12);
        bowCenter.position.set(0, 0.55, 0.32);
        legs[0].pivot.rotation.x = -0.05;
        legs[2].pivot.rotation.x = -0.05;
        legs[1].pivot.rotation.x = 1.1;
        legs[3].pivot.rotation.x = 1.1;
        tailPivot.position.set(0, 0.24, -0.36);
        tailPivot.rotation.y = Math.sin(t * 2.6) * 0.52;
      } else if (pose === 'stretch') {
        resetTransforms();
        // Big happy cat bow stretch: front paws low, fluffy rump high!
        torso.rotation.x = Math.PI / 2 + 0.46;
        torso.position.set(0, 0.35, -0.02);
        head.position.set(0, 0.44, 0.42);
        head.rotation.x = -0.35;
        collar.position.set(0, 0.34, 0.26);
        bowCenter.position.set(0, 0.3, 0.46);
        legs[0].pivot.rotation.x = -0.78;
        legs[2].pivot.rotation.x = -0.78;
        legs[1].pivot.rotation.x = 0.22;
        legs[3].pivot.rotation.x = 0.22;
        tailPivot.position.set(0, 0.56, -0.34);
        tailPivot.rotation.x = 0.35;
        tailPivot.rotation.y = Math.sin(t * 4.0) * 0.28;
      } else if (pose === 'nap') {
        resetTransforms();
        const breathe = Math.sin(t * 1.45);
        bodyRoot.position.y = -0.15;
        torso.scale.set(1.12 + breathe * 0.03, 0.92, 0.85 - breathe * 0.02);
        head.position.set(0.08, 0.42, 0.3);
        head.rotation.z = 0.28;
        head.rotation.x = 0.14;
        for (const l of legs) l.pivot.rotation.x = 1.25;
        tailPivot.position.set(0.16, 0.28, -0.28);
        tailPivot.rotation.y = 0.95;
      } else {
        resetTransforms();
        for (const l of legs) l.pivot.rotation.x *= 0.85;
        const breathe = Math.sin(t * 2.3);
        torso.scale.set(1 + breathe * 0.018, 1, 1 - breathe * 0.015);
        head.position.y = 0.64 + breathe * 0.015;
        head.rotation.z = Math.sin(t * 0.9) * 0.04;
        head.rotation.y = Math.sin(t * 0.65) * 0.14;
        tailPivot.rotation.y = Math.sin(t * 2.1) * 0.34;
      }

      // Gentle ear twitch & periodic blink (eyes softly shut during nap!)
      const tc = t % 4.2;
      const twitch = pose === 'nap' ? 0 : tc < 0.24 ? Math.sin((tc / 0.24) * Math.PI) * 0.22 : 0;
      rightEar.rotation.z = -0.22 - twitch;
      leftEar.rotation.z = 0.22 + (pose === 'nap' ? 0 : Math.sin(t * 0.8) * 0.03);

      const bc = t % 3.6;
      const eyeSy = pose === 'nap' || (bc > 3.38 && bc < 3.54) ? 0.12 : 1;
      for (const e of eyes) e.scale.y = eyeSy;
    },
  };
}
