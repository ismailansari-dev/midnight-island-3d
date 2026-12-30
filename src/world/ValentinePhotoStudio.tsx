import { useEffect, useMemo } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Valentine Mood Interior Photography Studio — Complete replacement of old Photo Booth.
 *   - Uses the user's supplied `valentine_mood_interior_photography_studio_gltf.zip`
 *     (normalized to `valentine_studio.glb`, ~6.4m wide, 79k tris, 1 shared PBR material,
 *     embedded `Take 001` floating hearts animation).
 *   - Adds a LARGE professional DSLR/mirrorless camera on a stable tripod facing the
 *     studio posing pad + two studio softbox lighting stands with soft balanced key/fill lights.
 */
export const VALENTINE_STUDIO_URL = '/models/landmarks/valentine_studio/valentine_studio.glb';

export function ValentinePhotoStudio() {
  const { scene, animations } = useGLTF(VALENTINE_STUDIO_URL);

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
          mat.roughness = Math.max(0.35, Math.min(0.88, mat.roughness));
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
    <group name="valentine_photo_studio_landmark">
      {/* Grounded Valentine Mood Interior Photography Studio GLB */}
      <primitive object={model} position={[0, 0.0, 0]} />

      {/* Balanced professional studio key/fill/rim lights */}
      <pointLight position={[0, 3.6, 2.8]} color="#FFF2E6" intensity={18} distance={15} decay={1.6} />
      <pointLight position={[-2.8, 2.6, 1.8]} color="#FFD6E4" intensity={9} distance={11} decay={1.7} />
      <pointLight position={[2.8, 2.6, 1.8]} color="#E6EEFF" intensity={9} distance={11} decay={1.7} />

      {/* LARGE Professional DSLR Camera on Heavy-Duty Tripod (moved to side so center photo view stays 100% clear!) */}
      <group position={[2.65, 0, 3.35]} rotation={[0, 0.52, 0]}>
        {/* 3 Tripod legs splayed stably on ground */}
        {[0, 2.094, 4.188].map((a, i) => (
          <mesh
            key={i}
            position={[Math.sin(a) * 0.36, 0.62, Math.cos(a) * 0.36]}
            rotation={[Math.cos(a) * 0.42, 0, -Math.sin(a) * 0.42]}
            castShadow
          >
            <cylinderGeometry args={[0.032, 0.024, 1.38, 10]} />
            <meshStandardMaterial color="#1b1f27" roughness={0.42} metalness={0.72} />
          </mesh>
        ))}
        {/* Center column + pan-tilt head */}
        <mesh position={[0, 1.18, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.048, 0.42, 12]} />
          <meshStandardMaterial color="#171a22" roughness={0.35} metalness={0.8} />
        </mesh>
        <mesh position={[0, 1.42, 0]} castShadow>
          <boxGeometry args={[0.22, 0.16, 0.24]} />
          <meshStandardMaterial color="#232834" roughness={0.4} metalness={0.7} />
        </mesh>
        {/* Prominent DSLR Body */}
        <mesh position={[0, 1.66, 0]} castShadow>
          <boxGeometry args={[0.62, 0.44, 0.38]} />
          <meshStandardMaterial color="#181b22" roughness={0.38} metalness={0.55} />
        </mesh>
        {/* Top viewfinder pentaprism hump + hot-shoe flash */}
        <mesh position={[0, 1.96, 0.02]} castShadow>
          <boxGeometry args={[0.28, 0.18, 0.26]} />
          <meshStandardMaterial color="#1d212a" roughness={0.35} metalness={0.6} />
        </mesh>
        <mesh position={[0.16, 2.08, -0.02]} castShadow>
          <boxGeometry args={[0.18, 0.12, 0.16]} />
          <meshStandardMaterial color="#fff8ef" emissive="#fff3df" emissiveIntensity={0.85} roughness={0.2} />
        </mesh>
        {/* Large Telephoto / Portrait Lens barrel facing -Z (toward posing studio!) */}
        <mesh position={[0, 1.66, -0.34]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.21, 0.42, 24]} />
          <meshStandardMaterial color="#12151c" roughness={0.3} metalness={0.75} />
        </mesh>
        {/* Red pro lens ring */}
        <mesh position={[0, 1.66, -0.44]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.194, 0.014, 8, 24]} />
          <meshStandardMaterial color="#e04352" roughness={0.35} metalness={0.4} />
        </mesh>
        {/* Coated glass front element */}
        <mesh position={[0, 1.66, -0.555]}>
          <circleGeometry args={[0.16, 24]} />
          <meshStandardMaterial color="#2a486e" roughness={0.08} metalness={0.95} envMapIntensity={1.2} />
        </mesh>
      </group>

      {/* Dual Professional Studio Softbox Lighting Stands */}
      {[-2.55, 2.55].map((sx, side) => {
        const yaw = side === 0 ? -0.55 : 0.55;
        return (
          <group key={side} position={[sx, 0, 2.85]} rotation={[0, yaw, 0]}>
            {[0, 2.094, 4.188].map((a, i) => (
              <mesh
                key={i}
                position={[Math.sin(a) * 0.28, 0.42, Math.cos(a) * 0.28]}
                rotation={[Math.cos(a) * 0.38, 0, -Math.sin(a) * 0.38]}
                castShadow
              >
                <cylinderGeometry args={[0.022, 0.018, 0.92, 8]} />
                <meshStandardMaterial color="#1a1d24" roughness={0.45} metalness={0.68} />
              </mesh>
            ))}
            <mesh position={[0, 1.35, 0]} castShadow>
              <cylinderGeometry args={[0.026, 0.03, 2.15, 8]} />
              <meshStandardMaterial color="#1a1d24" roughness={0.45} metalness={0.68} />
            </mesh>
            {/* Softbox housing */}
            <mesh position={[0, 2.38, 0.08]} rotation={[-0.22, 0, 0]} castShadow>
              <boxGeometry args={[0.92, 0.72, 0.36]} />
              <meshStandardMaterial color="#191c23" roughness={0.75} />
            </mesh>
            {/* Glowing diffuser panel facing studio */}
            <mesh position={[0, 2.38, -0.105]} rotation={[-0.22, Math.PI, 0]}>
              <planeGeometry args={[0.82, 0.62]} />
              <meshBasicMaterial color={side === 0 ? '#FFF1E6' : '#EDF3FF'} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

useGLTF.preload(VALENTINE_STUDIO_URL);
