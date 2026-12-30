import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getTerrainHeight, PALM_POSITIONS } from './layout';

/**
 * Reusable Tree Model Registry for the user-supplied `palm_tree_pack_gltf (1).zip`
 * fixed upright and optimized via Blender 5.3 (`tools/blender/fix_palm_and_build_bush.py`):
 *   - Source: `Palm_Tree_1.fbx` (234,064 raw tris, 2K BaseColor/Normal/ORM)
 *   - Baked transforms, stood 100% upright along +Y, root base at `Y_min = 0.000`, height `7.2 m`
 *   - LOD0 (inner/district palms): 18,725 tris, 1K embedded PBR textures
 *   - LOD1 (outer coastal ring):    5,851 tris, 1K embedded PBR textures
 *   - Multi-point terrain-slope grounding: zero floating & zero deeply buried trunks!
 */
export const PALM_PACK_REGISTRY = {
  lod0: '/models/trees/palm_pack/palm_lod0.glb',
  lod1: '/models/trees/palm_pack/palm_lod1.glb',
  baseHeight: 7.2,
  trunkRadius: 0.42,
} as const;

interface PalmTransform {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  tint: string;
}

const FOLIAGE_TINTS = ['#E4F3E0', '#D8ECD4', '#ECF6DF', '#D4E8D8', '#E8F0D8'];

/** Sample center + 4 surrounding points so sloped beach/meadow roots always seat flush! */
function computePalmGroundedY(x: number, z: number, scale: number, modelMinY: number): number {
  const r = 0.35 * scale;
  const minGround = Math.min(
    getTerrainHeight(x, z),
    getTerrainHeight(x + r, z),
    getTerrainHeight(x - r, z),
    getTerrainHeight(x, z + r),
    getTerrainHeight(x, z - r),
  );
  return minGround - modelMinY * scale - 0.06;
}

function extractMeshAndMaterial(scene: THREE.Group): {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
  modelMinY: number;
  uniformsRef: { uTime: { value: number } };
} {
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  const modelMinY = Number.isFinite(box.min.y) ? box.min.y : 0;

  let foundGeo: THREE.BufferGeometry | null = null;
  let foundMat: THREE.MeshStandardMaterial | null = null;
  scene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && !foundGeo) {
      const m = child as THREE.Mesh;
      const g = m.geometry.clone();
      g.applyMatrix4(m.matrixWorld);
      foundGeo = g;
      foundMat = (m.material as THREE.MeshStandardMaterial).clone();
    }
  });
  if (!foundGeo || !foundMat) {
    throw new Error('PalmTreePack: GLB missing mesh or material.');
  }

  const mat = foundMat as THREE.MeshStandardMaterial;
  mat.side = THREE.DoubleSide;
  mat.roughness = Math.max(0.70, mat.roughness);
  mat.metalness = 0.0;
  mat.envMapIntensity = 0.62;
  if (mat.normalMap) mat.normalScale = new THREE.Vector2(0.55, 0.55);

  // Vertex-shader ocean-breeze wind animation:
  // Roots & lower trunk (y <= 2.2m) stay 100% locked firmly in the ground!
  // Only upper canopy fronds sway gracefully with unique per-instance wind phase.
  const uniformsRef = { uTime: { value: 0 } };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = uniformsRef.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWindTime;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float hMask = smoothstep(2.2, 7.0, transformed.y);
        float instPhase = 0.0;
        #ifdef USE_INSTANCING
          instPhase = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.29;
        #endif
        float gust = sin(uWindTime * 1.15 + instPhase) * 0.14 + sin(uWindTime * 2.2 + instPhase * 1.7 + transformed.x * 1.3) * 0.045;
        float swayZ = cos(uWindTime * 0.90 + instPhase * 1.2 + transformed.z * 1.1) * 0.075;
        transformed.x += gust * hMask;
        transformed.z += swayZ * hMask;`,
      );
  };
  mat.customProgramCacheKey = () => 'palm_pack_wind_v2';

  return { geometry: foundGeo, material: mat, modelMinY, uniformsRef };
}

export function PalmTreePack() {
  const { scene: lod0Scene } = useGLTF(PALM_PACK_REGISTRY.lod0);
  const { scene: lod1Scene } = useGLTF(PALM_PACK_REGISTRY.lod1);

  const lod0Ref = useRef<THREE.InstancedMesh>(null);
  const lod1Ref = useRef<THREE.InstancedMesh>(null);

  const lod0Data = useMemo(() => extractMeshAndMaterial(lod0Scene), [lod0Scene]);
  const lod1Data = useMemo(() => extractMeshAndMaterial(lod1Scene), [lod1Scene]);

  const { nearTrees, farTrees } = useMemo(() => {
    const near: PalmTransform[] = [];
    const far: PalmTransform[] = [];
    PALM_POSITIONS.forEach((p, idx) => {
      const distFromCenter = Math.hypot(p.x, p.z);
      const isNear = distFromCenter < 56.5;
      const modelMinY = isNear ? lod0Data.modelMinY : lod1Data.modelMinY;
      const entry: PalmTransform = {
        x: p.x,
        y: computePalmGroundedY(p.x, p.z, p.scale, modelMinY),
        z: p.z,
        scale: p.scale,
        rotY: p.rotY,
        tint: FOLIAGE_TINTS[idx % FOLIAGE_TINTS.length],
      };
      if (isNear) near.push(entry);
      else far.push(entry);
    });
    return { nearTrees: near, farTrees: far };
  }, [lod0Data.modelMinY, lod1Data.modelMinY]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (lod0Ref.current) {
      nearTrees.forEach((t, i) => {
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(0, t.rotY, 0);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        lod0Ref.current!.setMatrixAt(i, dummy.matrix);
        color.set(t.tint);
        lod0Ref.current!.setColorAt(i, color);
      });
      lod0Ref.current.instanceMatrix.needsUpdate = true;
      if (lod0Ref.current.instanceColor) lod0Ref.current.instanceColor.needsUpdate = true;
      lod0Ref.current.computeBoundingSphere();
    }

    if (lod1Ref.current) {
      farTrees.forEach((t, i) => {
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(0, t.rotY, 0);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        lod1Ref.current!.setMatrixAt(i, dummy.matrix);
        color.set(t.tint);
        lod1Ref.current!.setColorAt(i, color);
      });
      lod1Ref.current.instanceMatrix.needsUpdate = true;
      if (lod1Ref.current.instanceColor) lod1Ref.current.instanceColor.needsUpdate = true;
      lod1Ref.current.computeBoundingSphere();
    }
  }, [nearTrees, farTrees]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    lod0Data.uniformsRef.uTime.value = t;
    lod1Data.uniformsRef.uTime.value = t;
  });

  return (
    <group name="palm_tree_pack_population">
      {nearTrees.length > 0 && (
        <instancedMesh
          ref={lod0Ref}
          args={[lod0Data.geometry, lod0Data.material, nearTrees.length]}
          castShadow
          receiveShadow
          frustumCulled
        />
      )}
      {farTrees.length > 0 && (
        <instancedMesh
          ref={lod1Ref}
          args={[lod1Data.geometry, lod1Data.material, farTrees.length]}
          castShadow
          receiveShadow
          frustumCulled
        />
      )}
    </group>
  );
}

useGLTF.preload(PALM_PACK_REGISTRY.lod0);
useGLTF.preload(PALM_PACK_REGISTRY.lod1);
