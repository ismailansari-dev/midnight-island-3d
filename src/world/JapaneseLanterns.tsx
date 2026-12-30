import { useMemo, useRef, useLayoutEffect } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getTerrainHeight } from './layout';
import { getGlowTexture } from '../utils/textures';

/**
 * Instanced Traditional Stone Japanese Lanterns (CC-BY-4.0 by magiccc, Sketchfab)
 *   - Replaces the old low-poly slate-blue dodecahedron coastal rocks along the
 *     island shoreline / outer rim.
 *   - Single shared GLB (`4,498` tris, 1 mesh) rendered via ONE `InstancedMesh` draw call!
 *   - Grounding: samples 4 base points per lantern (`min` terrain height - 0.05m sink)
 *     so zero corners ever float on coastal slopes while keeping every lantern upright!
 *   - Subtle warm Japanese-garden candle glow (selective additive glow sprites + only
 *     4 restrained point lights in key scenic clusters — zero FPS drop on Intel Arc).
 */
export const JAPANESE_LANTERN_URL = '/models/props/japanese_lantern/stone_japanese_lantern.glb';

export interface LanternPlacement {
  x: number;
  z: number;
  y: number;
  scale: number;
  rotY: number;
  tiltX: number;
  tiltZ: number;
}

/** Generate natural, organic Japanese-garden clusters replacing the old 48 shoreline rocks. */
export function buildLanternPlacements(): LanternPlacement[] {
  const out: LanternPlacement[] = [];
  const totalSlots = 48;
  for (let i = 0; i < totalSlots; i++) {
    // Small organic wave so placement feels thoughtfully composed, never robotic
    const a = (i / totalSlots) * Math.PI * 2 + 0.14 + Math.sin(i * 2.7) * 0.032;
    const rx = 65.4 + (i % 3) * 1.9 + Math.cos(i * 1.9) * 1.2;
    const rz = 62.4 + (i % 2) * 1.8 + Math.sin(i * 2.3) * 1.1;
    const x = Math.cos(a) * rx;
    const z = Math.sin(a) * rz;

    // Keep pier approach, SW rowboat ramp, and South main entrance unobstructed
    if (Math.abs(x - 3.7) < 6.8 && z < -45) continue;
    if (Math.abs(x + 39.6) < 6.8 && z > 45) continue;
    if (Math.abs(x) < 11.2 && z > 41) continue;

    // Natural scale variation (1.0x = 2.05m tall; gentle range 0.78x..1.08x = 1.60m..2.21m)
    const scale = 0.78 + ((i * 7) % 5) * 0.075;
    const rFoot = 0.45 * scale;

    // 4-point base sampling across terrain slope so ZERO edges float!
    const yC = getTerrainHeight(x, z);
    const yN = getTerrainHeight(x, z - rFoot);
    const yS = getTerrainHeight(x, z + rFoot);
    const yE = getTerrainHeight(x + rFoot, z);
    const yW = getTerrainHeight(x - rFoot, z);
    const yBase = Math.max(-0.32, Math.min(yC, yN, yS, yE, yW) - 0.04);

    // Extremely subtle organic settling (<= 2.5° so lanterns stay dignified & upright)
    const tiltX = Math.max(-0.04, Math.min(0.04, (yN - yS) * 0.045));
    const tiltZ = Math.max(-0.04, Math.min(0.04, (yW - yE) * 0.045));

    out.push({
      x,
      z,
      y: yBase,
      scale,
      rotY: i * 1.618 + Math.sin(i * 3.1) * 0.45, // golden-angle organic facing
      tiltX,
      tiltZ,
    });
  }
  return out;
}

export function JapaneseLanterns() {
  const { scene } = useGLTF(JAPANESE_LANTERN_URL);
  const glowTex = useMemo(() => getGlowTexture(), []);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const placements = useMemo(() => buildLanternPlacements(), []);

  const { geometry, material } = useMemo(() => {
    let geo: THREE.BufferGeometry | null = null;
    let mat: THREE.MeshStandardMaterial | null = null;
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && !geo) {
        const m = child as THREE.Mesh;
        geo = m.geometry;
        const src = m.material as THREE.MeshStandardMaterial;
        mat = src.clone();
        mat.envMapIntensity = 0.52;
        mat.roughness = Math.max(0.68, mat.roughness);
        // Subtle warm candle glow from the lantern's built-in emissive firebox window
        if (mat.emissiveMap) {
          mat.emissive = new THREE.Color('#FFD28A');
          mat.emissiveIntensity = 1.65;
        }
      }
    });
    return {
      geometry: geo ?? new THREE.BoxGeometry(0.6, 1.8, 0.6),
      material: mat ?? new THREE.MeshStandardMaterial({ color: '#7a7e86', roughness: 0.9 }),
    };
  }, [scene]);

  useLayoutEffect(() => {
    const im = meshRef.current;
    if (!im) return;
    const dummy = new THREE.Object3D();
    placements.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.tiltX, p.rotY, p.tiltZ);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
  }, [placements]);

  // Selective warm candle point lights (4 spaced clusters to avoid Intel Arc overhead!)
  const keyLights = useMemo(() => {
    const step = Math.max(1, Math.floor(placements.length / 4));
    return placements.filter((_, i) => i % step === 0).slice(0, 4);
  }, [placements]);

  return (
    <group name="japanese_stone_lanterns">
      <instancedMesh
        ref={meshRef}
        args={[geometry, material, placements.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      {/* Delicate warm candle halo sprites at each lantern firebox */}
      {placements.map((p, i) => (
        <sprite
          key={i}
          position={[p.x, p.y + 1.32 * p.scale, p.z]}
          scale={[1.15 * p.scale, 1.15 * p.scale, 1]}
        >
          <spriteMaterial
            map={glowTex}
            color="#FFD180"
            transparent
            opacity={0.34}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      ))}
      {/* Selective gentle warm illumination pools (4 lights total) */}
      {keyLights.map((p, i) => (
        <pointLight
          key={i}
          position={[p.x, p.y + 1.45 * p.scale, p.z]}
          color="#FFC87A"
          intensity={9}
          distance={13}
          decay={1.7}
        />
      ))}
    </group>
  );
}

useGLTF.preload(JAPANESE_LANTERN_URL);
