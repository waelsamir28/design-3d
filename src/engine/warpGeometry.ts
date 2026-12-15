import * as THREE from 'three';
import { WarpConfig } from '../types/studio';

/**
 * Applies Artistic 3D Warp deformations to an extruded BufferGeometry,
 * centers Z depth nicely, and normalizes UVs so procedural PBR textures
 * tile uniformly across letters and bevels.
 */
export function applyWarpAndNormalizeGeometry(
  geom: THREE.BufferGeometry,
  warp: WarpConfig,
  zCenterOffset = 0,
  aoDepth = 0.35
): THREE.BufferGeometry {
  geom.computeBoundingBox();
  const bbox = geom.boundingBox;
  if (!bbox) return geom;

  const size = new THREE.Vector3();
  bbox.getSize(size);
  const center = new THREE.Vector3();
  bbox.getCenter(center);

  const halfW = Math.max(0.5, size.x * 0.5);
  const halfH = Math.max(0.5, size.y * 0.5);
  const halfD = Math.max(0.1, size.z * 0.5);

  const pos = geom.attributes.position as THREE.BufferAttribute;
  const uv = geom.attributes.uv as THREE.BufferAttribute | undefined;

  // Center geometry along Z so rotations pivot naturally through the body of the 3D text
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i) - center.z + zCenterOffset;

    // Normalize UVs in world space before warping so patterns follow the warp smoothly
    if (uv) {
      uv.setXY(i, x * 0.6 + 0.5, y * 0.6 + 0.5);
    }

    const nx = x / halfW; // -1 to 1
    const ny = y / halfH; // -1 to 1
    const amt = warp.amount;
    const freq = warp.frequency;

    if (warp.mode !== 'none' && Math.abs(amt) > 0.001) {
      switch (warp.mode) {
        case 'arc': {
          // Smooth cinema poster arc bend
          const radius = Math.max(1.8, (halfW * 2.2) / Math.max(0.15, Math.abs(amt)));
          const sign = Math.sign(amt);
          const angle = (x / radius) * sign;
          const rEff = radius - y * sign;
          const newX = Math.sin(angle) * rEff * sign;
          const newY = (radius - Math.cos(angle) * rEff) * sign;
          x = newX;
          y = newY;
          break;
        }
        case 'skew': {
          // Dynamic speed italic skew
          x += y * amt * 0.65;
          break;
        }
        case 'wave': {
          // Sinusoidal kinetic wave along X
          const phase = nx * Math.PI * freq;
          y += Math.sin(phase) * amt * 0.48;
          z += Math.cos(phase) * amt * 0.16;
          break;
        }
        case 'twist': {
          // 3D helical twist around the X axis
          const twistAngle = nx * amt * 0.9 * freq;
          const cosA = Math.cos(twistAngle);
          const sinA = Math.sin(twistAngle);
          const newY = y * cosA - z * sinA;
          const newZ = y * sinA + z * cosA;
          y = newY;
          z = newZ;
          break;
        }
        case 'flag': {
          // Flowing 3D cloth/flag wave in Z + slight Y ripple
          const phase = nx * Math.PI * freq * 1.2 + ny * 0.4;
          z += Math.sin(phase) * amt * 0.55;
          y += Math.sin(phase * 0.7) * amt * 0.18;
          break;
        }
        case 'bulge': {
          // Heroic central comic/cinema bulge
          const r2 = nx * nx + ny * ny * 0.6;
          const factor = 1 + Math.max(0, 1 - r2) * amt * 0.55;
          y *= factor;
          z += Math.max(0, 1 - r2) * amt * 0.35;
          break;
        }
      }
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  if (uv) uv.needsUpdate = true;

  geom.computeVertexNormals();

  // Compute subtle geometric Ambient Occlusion vertex colors (recessed back edges & inner cavities darken slightly)
  const norm = geom.attributes.normal as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const aoStrength = Math.max(0, Math.min(1, aoDepth));

  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const nz = norm.getZ(i);
    const ny = norm.getY(i);

    // Recessed Z depth gradient + downward/inward crevice darkening
    const depthFactor = Math.max(0, Math.min(1, (z + halfD) / (halfD * 2 + 0.001)));
    const cavity =
      1 -
      aoStrength *
        (0.32 * (1 - depthFactor) + 0.22 * (1 - Math.abs(nz)) + 0.16 * Math.max(0, -ny));
    const shade = Math.max(0.38, Math.min(1.0, cavity));

    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeBoundingBox();
  geom.computeBoundingSphere();

  return geom;
}
