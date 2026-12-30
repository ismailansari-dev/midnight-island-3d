import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getTerrainHeight } from './layout';

/**
 * Reusable Tiny House component loaded ONCE from `/models/houses/tiny_house/tiny_house.glb`
 * (built via Blender 5.3 from user-supplied `tiny_house_render_test_lit_gltf.zip`):
 *   - Shared GPU geometries & materials across all 10 residential houses!
 *   - Root base normalized to `Y_min = 0.000`, cozy height `6.2 m`
 *   - 5-point foundation terrain sampling so ZERO houses float or tilt on slopes!
 *   - Warm subtle amber glow sprite at entrance porch for moonlit night charm.
 */
export const TINY_HOUSE_REGISTRY = {
  model: '/models/houses/tiny_house/tiny_house.glb',
  baseHeight: 6.2,
  colliderRadius: 3.1,
} as const;

export function TinyHouse({
  position,
  rotY = 0,
  scale = 1.0,
  glowTex,
}: {
  position: [number, number]; // [x, z]
  rotY?: number;
  scale?: number;
  glowTex?: THREE.CanvasTexture;
}) {
  const { scene } = useGLTF(TINY_HOUSE_REGISTRY.model);

  const { model, groundedY } = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        const n = (m.name || '').toLowerCase();
        const matName = ((m.material as THREE.MeshStandardMaterial)?.name || '').toLowerCase();
        // Strip unwanted render-test blue sky dome/backdrop (`Base_Web_0` / `material_21`) & ground patch (`Herbe`)
        if (n.includes('web') || matName.includes('material_21') || n.includes('herbe') || matName.includes('herbe') || matName.includes('15_-_default') || n.includes('tree')) {
          m.visible = false;
          return;
        }
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.roughness = Math.max(0.65, mat.roughness);
          mat.envMapIntensity = 0.55;
        }
      }
    });

    // Compute exact foundation height across 5 points around house footprint
    const [x, z] = position;
    const r = 2.4 * scale;
    const minY = Math.min(
      getTerrainHeight(x, z),
      getTerrainHeight(x + r, z),
      getTerrainHeight(x - r, z),
      getTerrainHeight(x, z + r),
      getTerrainHeight(x, z - r),
    );
    return { model: clone, groundedY: minY - 0.08 };
  }, [scene, position, scale]);

  return (
    <group position={[position[0], groundedY, position[1]]} rotation={[0, rotY, 0]} scale={scale}>
      <primitive object={model} />
      {glowTex && (
        <>
          <sprite position={[0, 2.2, 2.4]} scale={[2.4, 2.4, 1]}>
            <spriteMaterial map={glowTex} color="#FFD480" transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
        </>
      )}
    </group>
  );
}

useGLTF.preload(TINY_HOUSE_REGISTRY.model);
