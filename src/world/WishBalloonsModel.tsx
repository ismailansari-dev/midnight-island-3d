import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Colorful Wish Balloons GLB (from the user's supplied `colorful_balloons.zip`, assetfactory).
 * Replaces the old 6 procedural spheres while preserving the wooden crate, gentle floating
 * sway, and pop-to-wish interaction (`wishBalloonsPopped`).
 */
export const WISH_BALLOONS_URL = '/models/props/wish_balloons/colorful_balloons.glb';

export function WishBalloonsModel({ poppedCount }: { poppedCount: number }) {
  const { scene } = useGLTF(WISH_BALLOONS_URL);
  const floatRef = useRef<THREE.Group>(null);

  const model = useMemo(() => {
    const clone = scene.clone(true);
    let idx = 0;
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        m.userData.balloonIdx = idx++;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.envMapIntensity = 0.78;
          mat.roughness = Math.max(0.22, Math.min(0.65, mat.roughness));
        }
      }
    });
    return clone;
  }, [scene]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (floatRef.current) {
      floatRef.current.position.y = 0.68 + Math.sin(t * 1.4) * 0.08;
      floatRef.current.rotation.y = Math.sin(t * 0.55) * 0.14;
    }
    // Hide balloons sequentially as wishes are popped
    let idx = 0;
    model.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.visible = idx >= poppedCount;
        idx++;
      }
    });
  });

  return (
    <group ref={floatRef} name="colorful_wish_balloons_glb" position={[0, 0.68, 0]}>
      <primitive object={model} position={[0, 0, 0]} />
    </group>
  );
}

useGLTF.preload(WISH_BALLOONS_URL);
