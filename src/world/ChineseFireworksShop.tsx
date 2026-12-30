import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Chinese Fireworks Shop (CC-BY-4.0 by Salome_Vandereyt, Sketchfab)
 *   - Replaces the old procedural 5-cylinder `fireworkRack` crate completely.
 *   - Grounded cleanly with a subtle matching dark-stone base pad + warm festive
 *     entrance lantern glow.
 *   - Preserves the existing `firework_rack` interaction trigger & sky fireworks launch!
 */
export const FIREWORKS_SHOP_URL = '/models/shops/fireworks_shop/chinese_fireworks_shop.glb';

export function ChineseFireworksShop({ glowTex }: { glowTex: THREE.CanvasTexture }) {
  const { scene } = useGLTF(FIREWORKS_SHOP_URL);

  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.envMapIntensity = 0.62;
          mat.roughness = Math.max(0.5, mat.roughness);
        }
      }
    });
    return clone;
  }, [scene]);

  return (
    <group name="chinese_fireworks_shop_landmark">
      {/* Subtle stone foundation pad matching shop footprint */}
      <mesh position={[0, -0.14, 0]} receiveShadow castShadow>
        <boxGeometry args={[6.4, 0.32, 5.4]} />
        <meshStandardMaterial color="#2a2d36" roughness={0.88} />
      </mesh>

      {/* Supplied Chinese Fireworks Shop GLB */}
      <primitive object={model} position={[0, 0.0, 0]} />

      {/* Festive warm lantern illumination at front & side windows */}
      <pointLight position={[0, 3.0, 3.6]} color="#FFBE73" intensity={18} distance={15} decay={1.6} />
      <pointLight position={[-2.2, 2.8, 0.5]} color="#FFA559" intensity={9} distance={10} decay={1.7} />

      {/* Subtle warm additive lantern halos */}
      {[-1.7, 1.7].map((lx, i) => (
        <sprite key={i} position={[lx, 2.65, 2.65]} scale={[1.8, 1.8, 1]}>
          <spriteMaterial
            map={glowTex}
            color="#FFC87A"
            transparent
            opacity={0.34}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      ))}
    </group>
  );
}

useGLTF.preload(FIREWORKS_SHOP_URL);
