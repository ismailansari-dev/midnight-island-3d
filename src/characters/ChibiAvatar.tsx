import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';
import * as THREE from 'three';
import type { AnimState, AvatarId } from '../types';

/**
 * Iteration 12 Production Skeletal Character System:
 *  - Loads real Blender 5.3 rigged, weight-painted, animated `.glb` characters (`/models/alex.glb`, `/models/maya.glb`)
 *  - Uses `SkeletonUtils.clone()` so local player, companion, and remote multiplayer avatars each drive an
 *    independent skeleton and `THREE.AnimationMixer`!
 *  - Smoothly cross-fades embedded skeletal clips (`Idle`, `Walk`, `Dance`) + grounded sit/jump/hug/wave offsets.
 */
export function ChibiAvatar({
  avatar,
  anim = 'idle',
  name,
  bubble,
  speaking = false,
  hideTag = false,
}: {
  avatar: AvatarId;
  anim?: AnimState;
  name?: string;
  bubble?: string;
  speaking?: boolean;
  hideTag?: boolean;
}) {
  const isMaya = avatar === 'maya' || avatar === 'girl_custom';
  const modelUrl =
    avatar === 'girl_custom'
      ? '/models/girl_custom.glb'
      : avatar === 'maya'
      ? '/models/maya.glb'
      : '/models/alex.glb';
  const gltf = useGLTF(modelUrl);
  const rootRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<Record<string, THREE.AnimationAction>>({});
  const activeClipRef = useRef<string>('Idle');

  const model = useMemo(() => {
    const cloned = SkeletonUtils.clone(gltf.scene);
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const orig = m.material as THREE.MeshStandardMaterial;
        if (orig && orig.clone) {
          const mat = orig.clone();
          // Soft clay-matte / knit-wool finish matching cozy stylized reference characters
          mat.metalness = 0.0;
          mat.roughness = Math.max(0.76, Math.min(0.92, mat.roughness || 0.84));
          mat.envMapIntensity = 0.68;
          // Subtle warm fill on skin/face/scarf materials so faces stay bright & expressive at night
          const n = `${mat.name || ''} ${m.name || ''}`.toLowerCase();
          if (n.includes('skin') || n.includes('face') || n.includes('head')) {
            mat.emissive = new THREE.Color('#FFD2B8');
            mat.emissiveIntensity = 0.14;
            mat.roughness = 0.82;
          } else if (n.includes('coat') || n.includes('parka') || n.includes('jacket')) {
            mat.color.multiplyScalar(1.06);
            mat.roughness = 0.86;
          }
          m.material = mat;
        }
      }
    });
    return cloned;
  }, [gltf.scene]);

  useEffect(() => {
    const mixer = new THREE.AnimationMixer(model);
    mixerRef.current = mixer;
    const map: Record<string, THREE.AnimationAction> = {};
    for (const clip of gltf.animations) {
      const action = mixer.clipAction(clip);
      map[clip.name] = action;
    }
    actionsRef.current = map;
    const initial = map['Idle'] || Object.values(map)[0];
    if (initial) {
      initial.reset().play();
      activeClipRef.current = initial.getClip().name;
    }
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      mixerRef.current = null;
    };
  }, [model, gltf.animations]);

  // Cross-fade embedded skeletal clip cleanly whenever animation state changes
  useEffect(() => {
    const actions = actionsRef.current;
    const desiredName =
      anim === 'walk' || anim === 'run'
        ? 'Walk'
        : anim === 'dance'
        ? 'Dance'
        : 'Idle';
    const nextAction = actions[desiredName];
    const prevAction = actions[activeClipRef.current];
    if (nextAction && desiredName !== activeClipRef.current) {
      nextAction.reset().setEffectiveTimeScale(anim === 'run' ? 1.45 : 1.0).fadeIn(0.22).play();
      if (prevAction) prevAction.fadeOut(0.22);
      activeClipRef.current = desiredName;
    } else if (nextAction) {
      nextAction.setEffectiveTimeScale(anim === 'run' ? 1.45 : 1.0);
    }
  }, [anim]);

  useFrame((state, dt) => {
    const clampedDt = Math.min(0.05, dt);
    const mixer = mixerRef.current;
    if (mixer) mixer.update(clampedDt);
    if (!rootRef.current) return;
    const t = state.clock.elapsedTime;
    const phase = isMaya ? 1.15 : 0.0;

    // Physics-driven secondary motion: breathing, stride bounce, momentum lean, squash & stretch
    let targetY = 0;
    let targetRotX = 0;
    let targetRotZ = 0;
    let targetScaleX = 1;
    let targetScaleY = 1;
    let targetScaleZ = 1;

    if (anim === 'walk') {
      targetY = Math.abs(Math.sin(t * 7.4 + phase)) * 0.045;
      targetRotX = 0.055; // subtle forward momentum lean
      targetRotZ = Math.sin(t * 3.7 + phase) * 0.032; // natural hip/shoulder sway
    } else if (anim === 'run') {
      targetY = Math.abs(Math.sin(t * 11.8 + phase)) * 0.095;
      targetRotX = 0.14; // athletic forward lean
      targetRotZ = Math.sin(t * 5.9 + phase) * 0.048;
      targetScaleY = 1 + Math.sin(t * 11.8 + phase) * 0.025;
      targetScaleX = 1 - Math.sin(t * 11.8 + phase) * 0.014;
      targetScaleZ = targetScaleX;
    } else if (anim === 'jump') {
      targetY = 0.24;
      targetRotX = -0.05;
      targetScaleY = 1.07; // slight upward stretch
      targetScaleX = 0.96;
      targetScaleZ = 0.96;
    } else if (anim === 'sit') {
      targetY = -0.18;
      targetRotX = 0.04;
      targetRotZ = Math.sin(t * 1.1 + phase) * 0.018;
      targetScaleY = 0.98 + Math.sin(t * 1.8 + phase) * 0.012; // calm breathing
    } else if (anim === 'dance') {
      targetY = Math.abs(Math.sin(t * 6.2 + phase)) * 0.085;
      targetRotZ = Math.sin(t * 3.1 + phase) * 0.095;
      targetRotX = Math.cos(t * 6.2 + phase) * 0.04;
      targetScaleY = 0.97 + Math.abs(Math.sin(t * 6.2 + phase)) * 0.045;
    } else if (anim === 'wave') {
      targetY = Math.sin(t * 4.0 + phase) * 0.02;
      targetRotZ = Math.sin(t * 7.2 + phase) * 0.075;
    } else if (anim === 'hug') {
      targetRotX = 0.11;
      targetRotZ = Math.sin(t * 2.2 + phase) * 0.025;
      targetScaleY = 0.985 + Math.sin(t * 1.8 + phase) * 0.012;
    } else {
      // Natural calm idle breathing & micro weight-shift
      targetY = Math.sin(t * 1.9 + phase) * 0.01;
      targetRotZ = Math.sin(t * 0.85 + phase) * 0.016;
      targetScaleY = 1 + Math.sin(t * 1.9 + phase) * 0.016;
      targetScaleX = 1 - Math.sin(t * 1.9 + phase) * 0.008;
      targetScaleZ = targetScaleX;
    }

    const k = 1 - Math.exp(-12 * clampedDt);
    rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY, k);
    rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, k);
    rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, targetRotZ, k);
    rootRef.current.scale.set(
      THREE.MathUtils.lerp(rootRef.current.scale.x, targetScaleX, k),
      THREE.MathUtils.lerp(rootRef.current.scale.y, targetScaleY, k),
      THREE.MathUtils.lerp(rootRef.current.scale.z, targetScaleZ, k),
    );
  });

  return (
    <group>
      <group ref={rootRef}>
        <primitive object={model} />
      </group>

      {!hideTag && name && (
        <Html position={[0, isMaya ? 2.02 : 2.18, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
          <div className="avatar-label-wrap">
            {bubble && <div className="avatar-bubble">{bubble}</div>}
            <div className={`avatar-name-tag ${speaking ? 'speaking' : ''}`}>
              {speaking ? '● ' : ''}
              {name}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

useGLTF.preload('/models/alex.glb');
useGLTF.preload('/models/maya.glb');
useGLTF.preload('/models/girl_custom.glb');
