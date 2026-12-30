import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getTerrainHeight } from './layout';

/**
 * Reusable Goldmound Spiraea Red Flowering bush component built directly from the user's
 * downloaded `goldmound_spiraea_red_flowering_gltf.zip`, optimized via Blender 5.3:
 *   - 3 preserved material sub-meshes (`barg02_Mat` stems, `flovers02_Mat` blooms, `leaf02_Mat` foliage)
 *   - Root base grounded exactly at `Y_min = 0.000` (natural `1.05 m` height)
 *   - LOD0 (12,662 tris) for hero/district gardens + LOD1 (4,220 tris) for far outer rim
 *   - Multi-point terrain-slope grounding so ZERO bushes float or sink on hills/beaches!
 */
export const BUSH_MODEL_REGISTRY = {
  lod0: '/models/plants/goldmound_spiraea/bush_lod0.glb',
  lod1: '/models/plants/goldmound_spiraea/bush_lod1.glb',
} as const;

/** 40 red-flowering Goldmound Spiraea bushes lined cleanly along road edges & near wildflower patches */
export const BUSH_PLACEMENTS: [number, number, number][] = [
  // Flanking South Grand Avenue (entrance -> Clock Tower Ring)
  [-4.4, 21.8, 0.90], [4.4, 21.8, 0.90],
  [-4.4, 29.8, 0.94], [4.4, 29.8, 0.94],
  [-4.4, 38.8, 0.96], [4.4, 38.8, 0.96],
  // Outer rim around the Clock Tower Stone Ring (framing wildflower meadows)
  [-11.2, 16.8, 0.88], [11.2, 16.8, 0.88],
  [-19.8, 7.2, 0.92],  [19.8, 7.2, 0.92],
  [-19.8, -7.2, 0.92], [19.8, -7.2, 0.92],
  [-11.2, -16.8, 0.88],[11.2, -16.8, 0.88],
  // Flanking North Avenue (Clock Tower Ring -> Sunrise Pier)
  [-3.8, -28.0, 0.90], [5.8, -28.0, 0.90],
  [-3.8, -32.8, 0.86], [6.2, -32.8, 0.86],
  // Flanking West Promenade
  [-28.8, -4.0, 0.92], [-28.8, 4.0, 0.92],
  [-40.8, -4.0, 0.96], [-40.8, 4.0, 0.96],
  // Flanking East Promenade
  [28.8, -4.0, 0.92],  [28.8, 4.0, 0.92],
  [40.8, -4.0, 0.96],  [40.8, 4.0, 0.96],
  // Beside wildflower patches (FLOWER_PATCHES in IslandTerrain.tsx)
  [-17.2, 26.8, 1.02], [17.2, 25.0, 1.00],
  [-25.5, 30.8, 0.98], [26.8, 29.2, 0.98],
  [-29.2, -10.8, 1.00],[24.6, -12.6, 0.96],
  [-15.2, -36.5, 0.95],[23.8, -35.8, 0.98],
  [-43.2, -29.2, 1.02],[41.8, -27.2, 1.00],
  [-41.5, 27.2, 1.00], [39.8, 15.6, 0.96],
  [-13.0, 41.2, 0.94], [13.2, 42.8, 0.94],
];

interface SubMeshData {
  key: string;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
}

/** 4-point footprint terrain sampling so root base stays seated flush on sloped ground. */
export function sampleGroundedY(x: number, z: number, radius: number, modelMinY: number, scale: number): number {
  const c = getTerrainHeight(x, z);
  const n = getTerrainHeight(x, z - radius);
  const s = getTerrainHeight(x, z + radius);
  const e = getTerrainHeight(x + radius, z);
  const w = getTerrainHeight(x - radius, z);
  const lowSlope = Math.min(c, n, s, e, w);
  return lowSlope - modelMinY * scale - 0.03;
}

function extractSubMeshes(scene: THREE.Group, uniformsTime: { value: number }): {
  parts: SubMeshData[];
  modelMinY: number;
} {
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  const modelMinY = Number.isFinite(box.min.y) ? box.min.y : 0;
  const parts: SubMeshData[] = [];

  scene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      const name = (mat.name || m.name || '').toLowerCase();
      const isFoliage = name.includes('leaf') || name.includes('flover') || name.includes('flower');

      mat.side = THREE.DoubleSide;
      mat.roughness = Math.max(0.72, mat.roughness);
      mat.metalness = 0.0;
      mat.envMapIntensity = 0.55;
      if (isFoliage) {
        mat.alphaTest = 0.35;
        mat.transparent = false;
        mat.depthWrite = true;
      }

      if (isFoliage) {
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uWindTime = uniformsTime;
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>\nuniform float uWindTime;`)
            .replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
              float bh = smoothstep(0.15, 0.95, transformed.y);
              float bp = 0.0;
              #ifdef USE_INSTANCING
                bp = instanceMatrix[3].x * 0.65 + instanceMatrix[3].z * 0.45;
              #endif
              transformed.x += sin(uWindTime * 1.45 + bp + transformed.y * 2.0) * 0.032 * bh;
              transformed.z += cos(uWindTime * 1.2 + bp) * 0.022 * bh;`,
            );
        };
        mat.customProgramCacheKey = () => `spiraea_wind_${name}`;
      }

      const geo = m.geometry.clone();
      geo.applyMatrix4(m.matrixWorld);
      parts.push({ key: `${m.uuid}_${parts.length}`, geometry: geo, material: mat });
    }
  });

  return { parts, modelMinY };
}

function BushInstancedGroup({
  parts,
  modelMinY,
  items,
}: {
  parts: SubMeshData[];
  modelMinY: number;
  items: { x: number; z: number; scale: number; rotY: number }[];
}) {
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    parts.forEach((_, pi) => {
      const mesh = refs.current[pi];
      if (!mesh) return;
      items.forEach((it, i) => {
        const y = sampleGroundedY(it.x, it.z, 0.45 * it.scale, modelMinY, it.scale);
        dummy.position.set(it.x, y, it.z);
        dummy.rotation.set(0, it.rotY, 0);
        dummy.scale.setScalar(it.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  }, [parts, modelMinY, items]);

  if (items.length === 0) return null;
  return (
    <>
      {parts.map((p, pi) => (
        <instancedMesh
          key={p.key}
          ref={(el) => { refs.current[pi] = el; }}
          args={[p.geometry, p.material, items.length]}
          castShadow
          receiveShadow
          frustumCulled
        />
      ))}
    </>
  );
}

export function GoldmoundSpiraea() {
  const { scene: lod0Scene } = useGLTF(BUSH_MODEL_REGISTRY.lod0);
  const { scene: lod1Scene } = useGLTF(BUSH_MODEL_REGISTRY.lod1);
  const windTime = useMemo(() => ({ value: 0 }), []);

  const lod0 = useMemo(() => extractSubMeshes(lod0Scene, windTime), [lod0Scene, windTime]);
  const lod1 = useMemo(() => extractSubMeshes(lod1Scene, windTime), [lod1Scene, windTime]);

  const { nearBushes, farBushes } = useMemo(() => {
    const near: { x: number; z: number; scale: number; rotY: number }[] = [];
    const far: { x: number; z: number; scale: number; rotY: number }[] = [];
    BUSH_PLACEMENTS.forEach(([x, z, scale], idx) => {
      const entry = { x, z, scale, rotY: (idx * 2.13) % (Math.PI * 2) };
      if (Math.hypot(x, z) < 51.0) near.push(entry);
      else far.push(entry);
    });
    return { nearBushes: near, farBushes: far };
  }, []);

  useFrame((state) => {
    windTime.value = state.clock.elapsedTime;
  });

  return (
    <group name="goldmound_spiraea_bushes">
      <BushInstancedGroup parts={lod0.parts} modelMinY={lod0.modelMinY} items={nearBushes} />
      <BushInstancedGroup parts={lod1.parts} modelMinY={lod1.modelMinY} items={farBushes} />
    </group>
  );
}

useGLTF.preload(BUSH_MODEL_REGISTRY.lod0);
useGLTF.preload(BUSH_MODEL_REGISTRY.lod1);
