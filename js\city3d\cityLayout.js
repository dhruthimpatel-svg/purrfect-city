/**
 * Deterministic spatial layout for the Purrfect City 3D storybook valley.
 * Places the Town Square at (0,0,0), a gentle winding foreground stream,
 * two arched footbridges, and scenic neighbourhood pads for any number of subjects.
 */

import * as THREE from 'three';

export const PLAZA_RADIUS = 5.2;

/**
 * Gentle S-curving stream flowing from west to east just south of the town square.
 */
export function getStreamCurve() {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-44, 0, 4.2),
    new THREE.Vector3(-24, 0, 7.6),
    new THREE.Vector3(-12, 0, 8.2),
    new THREE.Vector3(-6.4, 0, 7.9),
    new THREE.Vector3(0, 0, 8.9),
    new THREE.Vector3(6.4, 0, 7.6),
    new THREE.Vector3(14, 0, 6.4),
    new THREE.Vector3(26, 0, 3.8),
    new THREE.Vector3(44, 0, 6.2),
  ]);
}

/**
 * Returns approximate Z of the stream at a given X (for clearing trees/props safely).
 */
export function getStreamDistanceSq(x, z, samples = 48) {
  const curve = getStreamCurve();
  let best = Infinity;
  for (let i = 0; i <= samples; i++) {
    const p = curve.getPoint(i / samples);
    const dx = x - p.x;
    const dz = z - p.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < best) best = d2;
  }
  return best;
}

/**
 * Fixed scenic neighbourhood pads for Step 1 layout (and first 6 subjects in Step 2).
 * Additional subjects beyond 6 automatically expand cleanly along an outer valley arc.
 */
export const BASE_NEIGHBOURHOOD_PADS = [
  { id: 'pad-west', label: 'West Meadow', x: -11.4, z: -0.6, rotY: 0.42 },
  { id: 'pad-nw', label: 'Sunrise Terrace', x: -9.0, z: -10.2, rotY: 0.62 },
  { id: 'pad-north', label: 'Hilltop Overlook', x: 0.0, z: -13.0, rotY: 0.0 },
  { id: 'pad-ne', label: 'Blossom Rise', x: 9.2, z: -9.8, rotY: -0.62 },
  { id: 'pad-east', label: 'Lantern Lane', x: 11.6, z: -0.4, rotY: -0.42 },
  { id: 'pad-south', label: 'Brookside Green', x: 0.0, z: 14.8, rotY: Math.PI },
];

export function getNeighbourhoodPad(index) {
  if (index < BASE_NEIGHBOURHOOD_PADS.length) {
    return BASE_NEIGHBOURHOOD_PADS[index];
  }
  const extraIdx = index - BASE_NEIGHBOURHOOD_PADS.length;
  const angle = -Math.PI * 0.82 + (extraIdx * 0.42) % (Math.PI * 0.64);
  const radius = 21.5 + Math.floor(extraIdx / 5) * 8.5;
  return {
    id: `pad-extra-${index}`,
    label: `District ${index + 1}`,
    x: Math.cos(angle) * radius,
    z: Math.sin(angle) * radius - 3,
    rotY: -angle - Math.PI / 2,
  };
}

/**
 * Footbridge placements computed right on the stream curve + tangent normal.
 */
export function getBridgeSpecs() {
  const curve = getStreamCurve();
  return [0.435, 0.568].map((t, idx) => {
    const pos = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    // Perpendicular direction across the stream
    const rotY = Math.atan2(tangent.x, tangent.z);
    return {
      id: idx === 0 ? 'bridge-west' : 'bridge-east',
      pos,
      rotY,
    };
  });
}

/**
 * Winding path curves connecting Town Square out to every neighbourhood pad & bridge.
 */
export function getPathCurves() {
  const bridges = getBridgeSpecs();
  const curves = [];

  for (const pad of BASE_NEIGHBOURHOOD_PADS) {
    if (pad.id === 'pad-south') {
      // Crosses both bridges gracefully to the South brookside pad
      for (const b of bridges) {
        const sign = b.pos.x < 0 ? -1 : 1;
        curves.push(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(sign * 2.8, 0, 4.1),
            new THREE.Vector3(b.pos.x * 0.82, 0, b.pos.z - 2.2),
            new THREE.Vector3(b.pos.x, 0, b.pos.z),
            new THREE.Vector3(b.pos.x * 0.72, 0, b.pos.z + 3.2),
            new THREE.Vector3(pad.x + sign * 1.4, 0, pad.z - 1.6),
          ])
        );
      }
      continue;
    }

    const dir = new THREE.Vector2(pad.x, pad.z).normalize();
    const start = new THREE.Vector3(dir.x * (PLAZA_RADIUS + 0.55), 0, dir.y * (PLAZA_RADIUS + 0.55));
    const end = new THREE.Vector3(pad.x - dir.x * 4.4, 0, pad.z - dir.y * 4.4);
    const mid = start.clone().lerp(end, 0.5);
    // Slight whimsical S-curve perpendicular offset
    const perp = new THREE.Vector3(-dir.y, 0, dir.x);
    mid.addScaledVector(perp, pad.x >= 0 ? 1.15 : -1.15);

    curves.push(new THREE.CatmullRomCurve3([start, mid, end]));
  }

  return curves;
}
