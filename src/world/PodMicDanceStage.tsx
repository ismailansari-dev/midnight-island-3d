import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/**
 * PodMic Dance Stage — Complete replacement of the previous Dancing Stage (`KusiStage`).
 *   - Uses the user's supplied `podmicstarter_glb.zip` (optimized to `podmic_stage.glb`,
 *     10.6 m wide × 6.14 m deep walnut lounge deck + fluted acoustic backdrop wall,
 *     studio monitors, articulated brass boom mic, audio interface, headphones & brass lamp).
 *   - Plays the embedded `BoomSweep` animation continuously via `AnimationMixer`.
 *   - Adds a leveled dark-slate foundation pad so sloped terrain never exposes gaps,
 *     wide accessible front step ramp (+Z), and restrained colored concert lighting.
 */
export const PODMIC_STAGE_URL = '/models/landmarks/podmic_stage/podmic_stage.glb';

const STAGE_BEAM_COLORS = ['#FFD27D', '#FF7EC7', '#6CCEFF'];

export function PodMicDanceStage({ glowTex }: { glowTex: THREE.CanvasTexture }) {
  const { scene, animations } = useGLTF(PODMIC_STAGE_URL);
  const groupRef = useRef<THREE.Group>(null);
  const beamRefs = useRef<(THREE.Group | null)[]>([]);
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const HIDE_PROPS_REGEX = /ReferenceHeadphones|MagSafePhoneDock|AudioInterfaceBox|PopFilterBracket|InsulatedTumblerTray|ArticulatedMicBoom|DeskClampBase/i;

  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      // Keep ONLY the walnut dance stage slab, rear acoustic wall, 2 big speaker boxes, and brass lamp!
      if (child.name && HIDE_PROPS_REGEX.test(child.name)) {
        child.visible = false;
        return;
      }
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.envMapIntensity = 0.72;
          if (mat.name && /oled|tungsten|glow/i.test(mat.name)) {
            mat.emissiveIntensity = Math.max(1.2, mat.emissiveIntensity || 1.2);
          }
        }
      }
    });
    return clone;
  }, [scene]);

  const { actions, names } = useAnimations(animations, model);

  useEffect(() => {
    const clipName = names.find((n) => /boom/i.test(n)) || names[0];
    if (clipName && actions[clipName]) {
      const act = actions[clipName]!;
      act.reset().setLoop(THREE.LoopRepeat, Infinity).play();
      act.timeScale = 0.65;
    }
    return () => {
      Object.values(actions).forEach((a) => a?.stop());
    };
  }, [actions, names]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    beamRefs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.z = Math.sin(t * 0.62 + i * 2.1) * 0.28;
      g.rotation.x = 0.42 + Math.cos(t * 0.48 + i * 1.4) * 0.1;
    });
    if (ringMatRef.current) {
      ringMatRef.current.opacity = 0.28 + 0.1 * Math.sin(t * 2.4);
    }
  });

  return (
    <group ref={groupRef} name="podmic_dance_stage_landmark">
      {/* Deep leveled slate foundation pad so sloped terrain never leaves floating corners */}
      <mesh position={[0, -0.34, 0]} receiveShadow castShadow>
        <boxGeometry args={[11.1, 0.68, 6.55]} />
        <meshStandardMaterial color="#1a1d26" roughness={0.86} metalness={0.08} />
      </mesh>
      {/* Trim lip around stage base */}
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <boxGeometry args={[11.35, 0.06, 6.8]} />
        <meshStandardMaterial color="#343947" roughness={0.82} />
      </mesh>

      {/* Wide walkable front entrance step / ramp (+Z facing Big Ben Plaza) */}
      <mesh position={[0, 0.09, 3.65]} receiveShadow castShadow>
        <boxGeometry args={[4.4, 0.18, 0.65]} />
        <meshStandardMaterial color="#3e2d22" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.19, 3.22]} receiveShadow castShadow>
        <boxGeometry args={[4.4, 0.22, 0.55]} />
        <meshStandardMaterial color="#4a3527" roughness={0.76} />
      </mesh>

      {/* Actual supplied PodMicStarter GLB (walnut deck, fluted wall, boom mic, monitors, lamp) */}
      <primitive object={model} position={[0, 0.0, 0]} />

      {/* Subtle overhead truss rail carrying 3 colored concert spotlights */}
      {[-3.2, 0, 3.2].map((bx, i) => (
        <group
          key={i}
          ref={(el) => { beamRefs.current[i] = el; }}
          position={[bx, 4.65, -0.6]}
          rotation={[0.42, 0, 0]}
        >
          <mesh position={[0, -2.55, 0]}>
            <cylinderGeometry args={[0.12, 1.45, 5.1, 16, 1, true]} />
            <meshBasicMaterial
              color={STAGE_BEAM_COLORS[i]}
              transparent
              opacity={0.06}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
      {/* Slim matte-black light poles flanking the acoustic wall */}
      {[-5.15, 5.15].map((px, i) => (
        <mesh key={i} position={[px, 2.35, -2.4]} castShadow>
          <cylinderGeometry args={[0.065, 0.08, 4.7, 10]} />
          <meshStandardMaterial color="#181b22" roughness={0.45} metalness={0.65} />
        </mesh>
      ))}
      <mesh position={[0, 4.68, -2.4]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.055, 0.055, 10.4, 10]} />
        <meshStandardMaterial color="#181b22" roughness={0.45} metalness={0.65} />
      </mesh>

      {/* Restrained colored stage lighting illuminating dancers & walnut deck */}
      <pointLight position={[0, 3.8, 1.4]} color="#FFD48A" intensity={22} distance={18} decay={1.6} />
      <pointLight position={[-3.4, 3.2, 0.2]} color="#FF88C8" intensity={11} distance={13} decay={1.65} />
      <pointLight position={[3.4, 3.2, 0.2]} color="#74CEFF" intensity={11} distance={13} decay={1.65} />

      {/* Soft warm halo above the stage deck */}
      <sprite position={[0, 2.3, 0.6]} scale={[10.5, 4.8, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#FFD696"
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {/* Luminous open dancing ring centered on the walkable walnut front deck */}
      <group position={[0, 0.34, 1.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <ringGeometry args={[2.25, 2.42, 48]} />
          <meshBasicMaterial
            ref={ringMatRef}
            color="#FFD27D"
            transparent
            opacity={0.34}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

useGLTF.preload(PODMIC_STAGE_URL);
