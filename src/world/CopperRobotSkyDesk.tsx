import { useEffect, useMemo } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Copper Robot Guide Sky Desk
 *   - Physical white board, steel legs, bezel, back panel, and tray have been COMPLETELY REMOVED.
 *   - Preserves the Copper Robot Guide (`copper_robot_guide.glb`, original materials,
 *     animations & lighting) centered cleanly on a refined dark-stone pedestal.
 */
export const COPPER_ROBOT_URL = '/models/props/copper_robot/copper_robot_guide.glb';

export function CopperRobotSkyDesk() {
  const { scene, animations } = useGLTF(COPPER_ROBOT_URL);

  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.envMapIntensity = 0.85;
        }
      }
    });
    return clone;
  }, [scene]);

  const { actions, names } = useAnimations(animations, model);

  useEffect(() => {
    const clip = names[0];
    if (clip && actions[clip]) {
      actions[clip]!.reset().setLoop(THREE.LoopRepeat, Infinity).play();
    }
    return () => {
      Object.values(actions).forEach((a) => a?.stop());
    };
  }, [actions, names]);

  return (
    <group name="copper_robot_sky_desk">
      {/* Sleek circular stone pedestal framing the Copper Robot Guide */}
      <mesh position={[0, -0.06, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.65, 1.85, 0.24, 32]} />
        <meshStandardMaterial color="#2a2f3a" roughness={0.84} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.065, 0]} receiveShadow>
        <ringGeometry args={[1.38, 1.52, 32]} />
        <meshStandardMaterial color="#b8764a" roughness={0.45} metalness={0.62} side={THREE.DoubleSide} />
      </mesh>

      {/* Preserved Copper Robot Guide (centered on pedestal, grounded cleanly) */}
      <primitive object={model} position={[0, 0.06, 0]} rotation={[0, 0.2, 0]} />

      {/* Focused warm key light highlighting the Copper Robot */}
      <pointLight position={[0.4, 3.4, 2.4]} color="#FFF2DC" intensity={18} distance={14} decay={1.6} />
    </group>
  );
}

useGLTF.preload(COPPER_ROBOT_URL);
