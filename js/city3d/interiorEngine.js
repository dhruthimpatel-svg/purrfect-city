/**
 * Lightweight Three.js engine for the cozy cottage INTERIOR view.
 * Renders the room, 5 distinct chapter items, projected razor-sharp HTML labels,
 * raycast clicking, gentle orbiting, and smooth animations.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createHouseInterior } from './interiorBuilders.js';
import { getRoomTheme } from './roomThemes.js';

export function createInteriorEngine({
  hostEl,
  labelsEl,
  subjectName,
  subjectColour = 'lavender',
  catProfile,
  modules,
  lowDetail = false,
  reducedMotion = false,
  onSelect,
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

  const theme = getRoomTheme(subjectColour);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(theme.bgColor);
  scene.fog = new THREE.FogExp2(theme.bgColor, 0.024);

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 60);
  camera.position.set(0, 3.65, 6.95);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.35, -1.2);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3.2;
  controls.maxDistance = 10.5;
  controls.minPolarAngle = Math.PI * 0.18;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minAzimuthAngle = -Math.PI * 0.38;
  controls.maxAzimuthAngle = Math.PI * 0.38;
  controls.update();

  // Warm cozy sunlit interior lighting
  scene.add(new THREE.HemisphereLight(0xfff1d6, 0x8f6b4b, 1.35));

  const sunLight = new THREE.DirectionalLight(0xffe1ad, 1.75);
  sunLight.position.set(-4.5, 6.5, 4.0);
  sunLight.castShadow = !lowDetail;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.left = -7;
  sunLight.shadow.camera.right = 7;
  sunLight.shadow.camera.top = 7;
  sunLight.shadow.camera.bottom = -7;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const backGlow = new THREE.PointLight(0xffcb7a, 2.2, 11, 1.6);
  backGlow.position.set(0, 3.4, -2.5);
  scene.add(backGlow);

  const interior = createHouseInterior({
    subjectName,
    subjectColour,
    catProfile,
    modules,
    lowDetail,
  });
  scene.add(interior.group);

  // Create clickable, razor-sharp HTML chapter-name labels projected from 3D!
  labelsEl.innerHTML = '';
  const labelElements = interior.labelAnchors.map((anchor) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `c3d-item-label is-${anchor.status}`;
    btn.innerHTML = `<span class="c3d-item-dot" aria-hidden="true"></span><span class="c3d-item-name"></span>`;
    btn.querySelector('.c3d-item-name').textContent = anchor.title;
    btn.title = `${anchor.itemLabel}: ${anchor.title}`;
    btn.addEventListener('click', () => {
      if (typeof onSelect === 'function') onSelect(anchor.info);
    });
    labelsEl.appendChild(btn);
    return { btn, anchor };
  });

  const projVec = new THREE.Vector3();
  function updateLabels() {
    const w = hostEl.clientWidth || window.innerWidth;
    const h = hostEl.clientHeight || 600;
    for (const { btn, anchor } of labelElements) {
      projVec.copy(anchor.worldPos).project(camera);
      const visible = projVec.z >= -1 && projVec.z <= 1;
      if (!visible) {
        btn.style.display = 'none';
        continue;
      }
      const x = (projVec.x * 0.5 + 0.5) * w;
      const y = (-projVec.y * 0.5 + 0.5) * h;
      btn.style.display = '';
      btn.style.transform = `translate(-50%, -100%) translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  }

  // Raycast clicking items inside the room
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = null;

  const onPointerDown = (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    if (!downPos) return;
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) {
      downPos = null;
      return;
    }
    downPos = null;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interior.pickables, true);
    if (hits.length > 0 && hits[0].object.userData.interactiveInfo) {
      if (typeof onSelect === 'function') onSelect(hits[0].object.userData.interactiveInfo);
    }
  };
  const onPointerMove = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interior.pickables, true);
    renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);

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
      interior.animate(simTime);
    }
    controls.update();
    renderer.render(scene, camera);
    updateLabels();
    rafId = requestAnimationFrame(tick);
  }
  tick();

  return {
    highlightLabel(id) {
      for (const { btn, anchor } of labelElements) {
        btn.classList.toggle('is-selected', anchor.id === id);
      }
    },
    setReducedMotion(val) {
      isReducedMotion = Boolean(val);
    },
    dispose() {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      labelsEl.innerHTML = '';
      controls.dispose();
      renderer.dispose();
      hostEl.innerHTML = '';
    },
  };
}
