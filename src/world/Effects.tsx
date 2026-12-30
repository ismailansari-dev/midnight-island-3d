import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useWorldStore } from '../store/useWorldStore';
import { getGlowTexture } from '../utils/textures';
import { audio } from '../utils/audio';

/**
 * Dynamic 3D particle VFX:
 *  - Multi-shape Fireworks (sphere, heart, ring) matching `cinematic_001`, `cinematic_021`, `gameplay_058`
 *  - Ascending sculpted Blender 5.3 Sky Lanterns (`/models/sky_lantern.glb`) with warm selective bloom
 *  - Floating pastel pink Heart puffs
 *  - Gentle sparkle snowfall during romantic Midnight Countdown / Hug Finale
 */
export function WorldEffects() {
  const { scene: lanternGltf } = useGLTF('/models/sky_lantern.glb');
  const glowTex = useMemo(() => getGlowTexture(), []);
  const fireworks = useWorldStore((s) => s.fireworks);
  const clearOldFireworks = useWorldStore((s) => s.clearOldFireworks);
  const lanterns = useWorldStore((s) => s.lanterns);
  const hearts = useWorldStore((s) => s.hearts);
  const countdownActive = useWorldStore((s) => s.countdownActive);
  const countdownElapsed = useWorldStore((s) => s.countdownElapsed);
  const spawnFirework = useWorldStore((s) => s.spawnFirework);
  const tickCountdown = useWorldStore((s) => s.tickCountdown);
  const mode = useWorldStore((s) => s.mode);
  const cinematicElapsed = useWorldStore((s) => s.cinematicElapsed);

  const lastBurstRef = useRef(0);
  const lanternRefs = useRef<(THREE.Group | null)[]>([]);
  const snowRef = useRef<THREE.Points>(null);

  const snowPositions = useMemo(() => {
    const count = 260;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 18;
      arr[i * 3 + 1] = Math.random() * 14;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 18 + 3;
    }
    return arr;
  }, []);

  const showSnow =
    countdownActive ||
    (mode === 'cinematic' &&
      (cinematicElapsed < 2.6 || (cinematicElapsed >= 19.5 && cinematicElapsed < 24.5) || cinematicElapsed >= 27.6));

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    clearOldFireworks();

    // Advance full 10s Midnight Countdown timeline & fire celebratory barrages!
    if (countdownActive) {
      tickCountdown(dt);
      if (countdownElapsed >= 10.0 && t - lastBurstRef.current > 0.68) {
        lastBurstRef.current = t;
        const shape = Math.random() > 0.4 ? 'heart' : 'ring';
        spawnFirework((Math.random() - 0.5) * 18, 11 + Math.random() * 6, -4 + Math.random() * 6, shape);
        audio.playFirework();
      }
    }

    // Drift ascending sky lanterns gently upward & sway
    lanternRefs.current.forEach((g, idx) => {
      const l = lanterns[idx];
      if (!g || !l) return;
      const age = (t * l.speed + l.phase) % 24;
      g.position.set(
        l.x + Math.sin(t * 0.5 + l.phase) * 0.9 + l.driftX * age,
        l.y + age * 0.65,
        l.z + Math.cos(t * 0.4 + l.phase) * 0.7 + l.driftZ * age,
      );
    });

    // Gentle falling sparkle snow
    if (snowRef.current && showSnow) {
      const pos = snowRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let ny = pos.getY(i) - dt * 1.45;
        if (ny < 0) ny = 14;
        pos.setY(i, ny);
      }
      pos.needsUpdate = true;
    }
  });

  const nowSec = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;

  return (
    <group>
      {/* Fireworks */}
      {fireworks.map((fw) => (
        <FireworkInstance key={fw.id} fw={fw} glowTex={glowTex} />
      ))}

      {/* Clickable Sculpted Glowing Sky Lanterns (Blender 5.3 GLB) — click any lantern to read its wish for 10s! */}
      {lanterns.map((l, idx) => (
        <group
          key={l.id}
          ref={(el) => { lanternRefs.current[idx] = el; }}
          position={[l.x, l.y, l.z]}
          scale={0.92}
          onClick={(e) => {
            e.stopPropagation();
            useWorldStore.getState().openWishLantern(l);
          }}
          onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { document.body.style.cursor = 'auto'; }}
        >
          <LanternInstance baseScene={lanternGltf} />
          <sprite scale={[2.4, 2.6, 1]}>
            <spriteMaterial map={glowTex} color="#FFA94D" transparent opacity={0.38} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
          </sprite>
        </group>
      ))}

      {/* Floating Pink Hearts */}
      {hearts.map((h) => {
        const age = Math.max(0, nowSec - h.bornAt);
        if (age > 3.5) return null;
        const alpha = Math.max(0, 1 - age / 3.5);
        return (
          <HeartMesh key={h.id} x={h.x} y={h.y + age * 1.15} z={h.z} scale={0.32 + alpha * 0.25} opacity={alpha * 0.85} />
        );
      })}

      {/* Sparkle snowfall during Midnight Countdown / Romantic Close-ups */}
      {showSnow && (
        <points ref={snowRef}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[snowPositions, 3]} />
          </bufferGeometry>
          <pointsMaterial map={glowTex} color="#FFF8EB" size={0.38} transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} />
        </points>
      )}
    </group>
  );
}

function FireworkInstance({ fw, glowTex }: { fw: { id: number; x: number; y: number; z: number; color: string; shape: 'sphere' | 'heart' | 'ring'; bornAt: number }; glowTex: THREE.CanvasTexture }) {
  const ptsRef = useRef<THREE.Points>(null);

  const dirs = useMemo(() => {
    const count = 48;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      if (fw.shape === 'heart') {
        const t = (i / count) * Math.PI * 2;
        arr[i * 3] = (16 * Math.pow(Math.sin(t), 3)) / 15;
        arr[i * 3 + 1] = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 15;
        arr[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
      } else if (fw.shape === 'ring') {
        const a = (i / count) * Math.PI * 2;
        arr[i * 3] = Math.cos(a);
        arr[i * 3 + 1] = Math.sin(a) * 0.85;
        arr[i * 3 + 2] = Math.sin(a) * 0.3;
      } else {
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const r = 0.65 + Math.random() * 0.55;
        arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        arr[i * 3 + 1] = r * Math.cos(phi);
        arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      }
    }
    return arr;
  }, [fw.shape]);

  const positions = useMemo(() => new Float32Array(48 * 3), []);

  useFrame(() => {
    if (!ptsRef.current) return;
    const age = performance.now() / 1000 - fw.bornAt;
    const spread = Math.min(1, age / 0.85) * 4.4;
    const gravity = age * age * 0.9;
    const pos = ptsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < 48; i++) {
      pos.setXYZ(
        i,
        dirs[i * 3] * spread,
        dirs[i * 3 + 1] * spread - gravity,
        dirs[i * 3 + 2] * spread,
      );
    }
    pos.needsUpdate = true;
    const mat = ptsRef.current.material as THREE.PointsMaterial;
    mat.opacity = Math.max(0, 1 - age / 2.6);
  });

  return (
    <points ref={ptsRef} position={[fw.x, fw.y, fw.z]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial map={glowTex} color={fw.color} size={1.15} transparent opacity={1} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

const heartGeoCache = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.35);
  s.bezierCurveTo(-0.55, 0.05, -0.45, 0.55, 0, 0.25);
  s.bezierCurveTo(0.45, 0.55, 0.55, 0.05, 0, -0.35);
  return new THREE.ShapeGeometry(s);
})();

function HeartMesh({ x, y, z, scale, opacity }: { x: number; y: number; z: number; scale: number; opacity: number }) {
  return (
    <mesh geometry={heartGeoCache} position={[x, y, z]} scale={scale}>
      <meshBasicMaterial color="#FFB3D1" transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

function LanternInstance({ baseScene }: { baseScene: THREE.Group }) {
  const model = useMemo(() => baseScene.clone(true), [baseScene]);
  return <primitive object={model} />;
}

useGLTF.preload('/models/sky_lantern.glb');
