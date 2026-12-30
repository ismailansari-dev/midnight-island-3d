import { useEffect, useMemo } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/**
 * ArchCraft Pavilion — Complete replacement of the previous "You or me?" Quiz Stage.
 *   - Uses the user's supplied `archcraftstarter_glb.zip` (optimized to
 *     `public/models/landmarks/archcraft_pavilion/archcraft_pavilion.glb`, 8.4m wide × 4.86m deep,
 *     60k tris, embedded `ArchCraft_DemoLoop` animation).
 *   - Features fluted walnut pivot door + backlit onyx, crystal chandelier stand,
 *     Calacatta Viola marble block, structural steel-concrete beam node, and optical survey station
 *     on a honed travertine & brushed-brass museum plinth.
 */
export const ARCHCRAFT_URL = '/models/landmarks/archcraft_pavilion/archcraft_pavilion.glb';

export function ArchCraftPavilion({ glowTex }: { glowTex: THREE.CanvasTexture }) {
  const { scene, animations } = useGLTF(ARCHCRAFT_URL);

  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.envMapIntensity = 0.78;
          if (mat.name && /onyx|led|cove|crystal/i.test(mat.name)) {
            mat.emissiveIntensity = Math.max(0.85, mat.emissiveIntensity || 0.85);
          }
        }
      }
    });
    return clone;
  }, [scene]);

  const { actions, names } = useAnimations(animations, model);

  useEffect(() => {
    const clip = names[0];
    if (clip && actions[clip]) {
      const act = actions[clip]!;
      act.reset().setLoop(THREE.LoopRepeat, Infinity).play();
    }
    return () => {
      Object.values(actions).forEach((a) => a?.stop());
    };
  }, [actions, names]);

  return (
    <group name="archcraft_pavilion_landmark">
      {/* Leveled dark slate sub-plinth so sloped terrain never exposes floating corners */}
      <mesh position={[0, -0.28, 0]} receiveShadow castShadow>
        <boxGeometry args={[8.7, 0.56, 5.15]} />
        <meshStandardMaterial color="#1f232c" roughness={0.86} metalness={0.08} />
      </mesh>

      {/* Supplied ArchCraftStarter GLB (grounded at Y = 0) */}
      <primitive object={model} position={[0, 0.0, 0]} />

      {/* Warm museum gallery illumination highlighting the chandelier, onyx door & steel beam */}
      <pointLight position={[0, 3.6, 1.8]} color="#FFE2B0" intensity={18} distance={15} decay={1.6} />
      <pointLight position={[-2.2, 2.4, 0.4]} color="#FFD69C" intensity={10} distance={10} decay={1.7} />

      {/* Soft crystal chandelier warm halo */}
      <sprite position={[-0.9, 2.55, 0.25]} scale={[3.4, 3.4, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#FFE3A8"
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  );
}

useGLTF.preload(ARCHCRAFT_URL);
