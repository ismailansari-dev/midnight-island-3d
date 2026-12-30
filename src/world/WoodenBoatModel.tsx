import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Quixel Megascans Wooden Boat GLB (from the user's supplied `wooden_boat_vemgdcmbw_gltf_mid.zip`).
 * Replaces the old procedural low-poly teal cylinder hull completely while keeping the
 * sailing animation, dock mooring position, fairy lights, and seated couple intact!
 */
export const WOODEN_BOAT_URL = '/models/rides/wooden_boat.glb';

export function WoodenBoatModel() {
  const { scene } = useGLTF(WOODEN_BOAT_URL);

  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.envMapIntensity = 0.65;
          mat.roughness = Math.max(0.55, mat.roughness);
        }
      }
    });
    return clone;
  }, [scene]);

  return (
    <group name="wooden_boat_glb">
      {/* Seated slightly into the water plane so the keel rests naturally with zero floating */}
      <primitive object={model} position={[0, -0.06, 0]} />
    </group>
  );
}

useGLTF.preload(WOODEN_BOAT_URL);
