import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Reusable Coffee Shop component (CC-BY-4.0 by threadripper, Sketchfab):
 *   - Loaded ONCE from `/models/shops/coffee_shop/coffee_shop.glb`
 *   - Replaces the old procedural Tea/Chai Stall cleanly while preserving
 *     the existing shop interaction trigger & UI flow!
 *   - Adds subtle warm amber nighttime café illumination contrasting cool moonlight.
 */
export const COFFEE_SHOP_URL = '/models/shops/coffee_shop/coffee_shop.glb';

export function CoffeeShop({ glowTex }: { glowTex: THREE.CanvasTexture }) {
  const { scene } = useGLTF(COFFEE_SHOP_URL);

  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.roughness = Math.max(0.55, mat.roughness);
          mat.envMapIntensity = 0.58;
        }
      }
    });
    return clone;
  }, [scene]);

  return (
    <group name="coffee_shop_landmark">
      <primitive object={model} />
      {/* Cozy warm amber café doorway & awning illumination */}
      <pointLight position={[0, 2.8, 3.2]} color="#FFD28E" intensity={14} distance={14} decay={1.6} />
      <sprite position={[0, 2.6, 2.8]} scale={[3.0, 2.4, 1]}>
        <spriteMaterial map={glowTex} color="#FFD480" transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
    </group>
  );
}

useGLTF.preload(COFFEE_SHOP_URL);
