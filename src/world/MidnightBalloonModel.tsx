import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Midnight Balloon GLB (exported from the user's supplied `free_baloons_lp.zip` / `free baloons lp.blend`).
 * Replaces the old procedural LatheGeometry + cylinder basket/ropes cleanly while preserving
 * the entire floating flight animation, launchpad, seated couple & camera transitions!
 */
export const MIDNIGHT_BALLOON_URL = '/models/rides/midnight_balloon.glb';

export function MidnightBalloonModel({ glowTex }: { glowTex: THREE.CanvasTexture }) {
  const { scene } = useGLTF(MIDNIGHT_BALLOON_URL);

  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.side = THREE.DoubleSide;
          mat.envMapIntensity = 0.72;
          mat.roughness = Math.max(0.42, Math.min(0.88, mat.roughness));
        }
      }
    });
    return clone;
  }, [scene]);

  return (
    <group name="midnight_balloon_glb">
      {/* Supplied Hot Air Balloon with genuinely hollowed open-top original basket (edited in Blender 5.3) */}
      <primitive object={model} position={[0, 0, 0]} />
      {/* Subtle warm burner illumination keeping the balloon crisp against the Starry Galaxy sky */}
      <pointLight position={[0, 4.4, 0]} color="#FFD696" intensity={20} distance={18} decay={1.6} />
      <sprite position={[0, 3.8, 0]} scale={[2.8, 2.8, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#FFD27D"
          transparent
          opacity={0.42}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  );
}

useGLTF.preload(MIDNIGHT_BALLOON_URL);
