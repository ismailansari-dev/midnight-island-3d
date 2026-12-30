import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Reusable Cozy Campfire component (CC-BY-4.0 by aqpetteri, Sketchfab):
 *   - Plays the REAL embedded `MorphBake` shape-key animation (4 morph targets on `mesh_1` Flames!)
 *     via Three.js `AnimationMixer` (zero fake rotation!).
 *   - Filters out the scene's giant 57×57m Ground plane, giant distant rocks & grass cards
 *     so only the glowing Firewood logs, hearth Stones, and animated Flames render!
 *   - Adds 1 dynamic flickering warm orange pointLight + 28 lightweight rising glowing embers.
 */
export const CAMPFIRE_MODEL_URL = '/models/props/cozy_campfire/scene.gltf';

const HIDDEN_MATS = new Set(['ground', 'grass']);
const HIDDEN_NAMES = new Set(['object_54', 'object_56', 'object_66', 'object_20']);

export function CozyCampfire({ glowTex }: { glowTex: THREE.CanvasTexture }) {
  const { scene, animations } = useGLTF(CAMPFIRE_MODEL_URL);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const fireLightRef = useRef<THREE.PointLight>(null);
  const emberRef = useRef<THREE.Points>(null);

  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        const mn = (m.name || '').toLowerCase();
        const mat = m.material as THREE.MeshStandardMaterial;
        const matName = (mat?.name || '').toLowerCase();

        // Hide giant 57m Ground plane, giant distant boulders & tiny grass cards
        if (HIDDEN_MATS.has(matName) || HIDDEN_NAMES.has(mn) || mn.startsWith('object_3') || mn.startsWith('object_4') && mn !== 'object_4' || mn.startsWith('object_5') || mn.startsWith('object_6') && mn !== 'object_6') {
          m.visible = false;
          return;
        }

        if (matName.includes('flame')) {
          m.castShadow = false;
          m.receiveShadow = false;
          const fmat = mat.clone();
          fmat.side = THREE.DoubleSide;
          fmat.emissive = new THREE.Color('#FF922B');
          fmat.emissiveIntensity = 1.45;
          fmat.roughness = 0.4;
          fmat.transparent = true;
          fmat.opacity = 0.94;
          m.material = fmat;
        } else if (matName.includes('firewood')) {
          m.castShadow = true;
          m.receiveShadow = true;
          const wmat = mat.clone();
          wmat.emissiveIntensity = 1.2;
          m.material = wmat;
        } else {
          m.castShadow = true;
          m.receiveShadow = true;
        }
      }
    });
    return clone;
  }, [scene]);

  useEffect(() => {
    if (!animations || animations.length === 0) return;
    const mixer = new THREE.AnimationMixer(model);
    const clip = animations.find((a) => a.name.toLowerCase().includes('morph')) ?? animations[0];
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.play();
    mixerRef.current = mixer;
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      mixerRef.current = null;
    };
  }, [model, animations]);

  // 28 lightweight rising glowing embers
  const emberData = useMemo(() => {
    const count = 28;
    const pos = new Float32Array(count * 3);
    const seeds = Array.from({ length: count }, (_, i) => ({
      angle: (i / count) * Math.PI * 2 + (i % 3) * 0.4,
      r: 0.12 + (i % 5) * 0.08,
      speed: 0.45 + (i % 4) * 0.18,
      phase: i * 0.37,
    }));
    return { pos, seeds };
  }, []);

  useFrame((state, rawDt) => {
    const dt = Math.min(0.05, rawDt);
    const t = state.clock.elapsedTime;
    if (mixerRef.current) mixerRef.current.update(dt * 0.9);
    if (fireLightRef.current) {
      fireLightRef.current.intensity = 17 + Math.sin(t * 10.5) * 2.8 + Math.cos(t * 17.2) * 1.4;
    }
    if (emberRef.current) {
      const attr = emberRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < emberData.seeds.length; i++) {
        const s = emberData.seeds[i];
        const age = (t * s.speed + s.phase) % 2.4;
        const p = age / 2.4;
        attr.setXYZ(
          i,
          Math.cos(s.angle + t * 0.5) * (s.r + p * 0.42),
          0.35 + p * 2.85,
          Math.sin(s.angle + t * 0.5) * (s.r + p * 0.42),
        );
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <group name="cozy_campfire_shape_key">
      <group scale={0.28} position={[0, 0.05, 0]}>
        <primitive object={model} />
      </group>
      <sprite position={[0, 0.95, 0]} scale={[3.4, 3.4, 1]}>
        <spriteMaterial map={glowTex} color="#FFA94D" transparent opacity={0.48} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <pointLight ref={fireLightRef} position={[0, 1.35, 0]} color="#FFA952" intensity={17} distance={16} decay={1.6} />
      <points ref={emberRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[emberData.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial map={glowTex} color="#FFD27D" size={0.18} transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
  );
}

useGLTF.preload(CAMPFIRE_MODEL_URL);
