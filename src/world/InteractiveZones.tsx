import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getTerrainHeight, WORLD_LANDMARKS } from './layout';
import { CozyCampfire } from './CozyCampfire';
import { CoffeeShop } from './CoffeeShop';
import { PodMicDanceStage } from './PodMicDanceStage';
import { ValentinePhotoStudio } from './ValentinePhotoStudio';
import { ArchCraftPavilion } from './ArchCraftPavilion';
import { CopperRobotSkyDesk } from './CopperRobotSkyDesk';
import { ChineseFireworksShop } from './ChineseFireworksShop';
import { EventFloatingSign } from './EventFloatingSign';
import { WishBalloonsModel } from './WishBalloonsModel';
import {
  getGlowTexture,
  getPolaroidTexture,
  getStripedTexture,
} from '../utils/textures';
import { useWorldStore } from '../store/useWorldStore';
import type { PolaroidMemory } from '../types';

/**
 * All interactive landmarks & activity zones faithfully positioned to match references.
 */
export function InteractiveZones() {
  const glowTex = useMemo(() => getGlowTexture(), []);
  const awningTex = useMemo(() => getStripedTexture('#E24D62', '#FAF6F0', 12, true), []);

  const memories = useWorldStore((s) => s.memories);
  const viewedMemories = useWorldStore((s) => s.viewedMemories);
  const polaroidCustomImages = useWorldStore((s) => s.polaroidCustomImages);
  const mode = useWorldStore((s) => s.mode);
  const stars = useWorldStore((s) => s.stars);
  const foundStars = useWorldStore((s) => s.foundStars);
  const wishBalloonsPopped = useWorldStore((s) => s.wishBalloonsPopped);
  const skyStrokes = useWorldStore((s) => s.skyStrokes);

  const flameRef = useRef<THREE.Group>(null);
  const fireLightRef = useRef<THREE.PointLight>(null);
  const starRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Flickering beach campfire
    if (flameRef.current) {
      flameRef.current.scale.set(
        1 + Math.sin(t * 9) * 0.07,
        1 + Math.sin(t * 12) * 0.14,
        1 + Math.cos(t * 8) * 0.07,
      );
      flameRef.current.rotation.y = Math.sin(t * 2.5) * 0.2;
    }
    if (fireLightRef.current) {
      fireLightRef.current.intensity = 15 + Math.sin(t * 11) * 3;
    }
    // Floating collectible golden stars
    starRefs.current.forEach((m, i) => {
      if (!m) return;
      m.rotation.y = t * 1.6 + i;
      m.position.y = 1.05 + Math.sin(t * 2.4 + i) * 0.22;
    });
  });

  // Sample 5 foundation points under Kusi Stage and seat slightly below the lowest corner so zero gaps show
  const stX = WORLD_LANDMARKS.danceFloor.x;
  const stZ = WORLD_LANDMARKS.danceFloor.z;
  const dfY = Math.min(
    getTerrainHeight(stX, stZ),
    getTerrainHeight(stX - 2.0, stZ - 5.5),
    getTerrainHeight(stX + 2.0, stZ + 5.5),
    getTerrainHeight(stX - 4.5, stZ + 2.5),
    getTerrainHeight(stX + 4.5, stZ - 2.5),
  );
  const qY = getTerrainHeight(WORLD_LANDMARKS.quizStage.x, WORLD_LANDMARKS.quizStage.z);
  const cY = getTerrainHeight(WORLD_LANDMARKS.chaiStall.x, WORLD_LANDMARKS.chaiStall.z);
  const pbY = getTerrainHeight(WORLD_LANDMARKS.photoBooth.x, WORLD_LANDMARKS.photoBooth.z);
  const fY = getTerrainHeight(WORLD_LANDMARKS.campfire.x, WORLD_LANDMARKS.campfire.z);
  const eY = getTerrainHeight(WORLD_LANDMARKS.skyWriteEasel.x, WORLD_LANDMARKS.skyWriteEasel.z);
  const ltY = getTerrainHeight(WORLD_LANDMARKS.lanternTable.x, WORLD_LANDMARKS.lanternTable.z);
  const wbY = getTerrainHeight(WORLD_LANDMARKS.wishBalloons.x, WORLD_LANDMARKS.wishBalloons.z);
  const fwY = getTerrainHeight(WORLD_LANDMARKS.fireworkRack.x, WORLD_LANDMARKS.fireworkRack.z);

  return (
    <group>
      {/* 1. PODMIC DANCING STAGE (faces Big Ben center!) */}
      <group
        position={[WORLD_LANDMARKS.danceFloor.x, dfY, WORLD_LANDMARKS.danceFloor.z]}
        rotation={[0, WORLD_LANDMARKS.danceFloor.rotY, 0]}
      >
        <PodMicDanceStage glowTex={glowTex} />
        <EventFloatingSign title="DANCING STAGE" accent="#B388FF" y={7.2} scale={1.08} />
      </group>

      {/* 2. ARCHCRAFT PAVILION (faces Big Ben center!) */}
      <group
        position={[WORLD_LANDMARKS.quizStage.x, qY, WORLD_LANDMARKS.quizStage.z]}
        rotation={[0, Math.atan2(-WORLD_LANDMARKS.quizStage.x, -WORLD_LANDMARKS.quizStage.z), 0]}
      >
        <ArchCraftPavilion glowTex={glowTex} />
        <EventFloatingSign title="ARCHCRAFT PAVILION" accent="#5EFFA8" y={6.8} scale={1.02} />
      </group>

      {/* 3. COFFEE SHOP (faces Big Ben center!) */}
      <group
        position={[WORLD_LANDMARKS.chaiStall.x, cY - 0.05, WORLD_LANDMARKS.chaiStall.z]}
        rotation={[0, Math.atan2(-WORLD_LANDMARKS.chaiStall.x, -WORLD_LANDMARKS.chaiStall.z), 0]}
      >
        <CoffeeShop glowTex={glowTex} />
        <EventFloatingSign title="COFFEE SHOP" accent="#FFBC70" y={6.2} />
      </group>

      {/* 4. VALENTINE MOOD INTERIOR PHOTOGRAPHY STUDIO (faces Big Ben center!) */}
      <group
        position={[WORLD_LANDMARKS.photoBooth.x, pbY, WORLD_LANDMARKS.photoBooth.z]}
        rotation={[0, Math.atan2(-WORLD_LANDMARKS.photoBooth.x, -WORLD_LANDMARKS.photoBooth.z), 0]}
      >
        <ValentinePhotoStudio />
        <EventFloatingSign title="PHOTO STUDIO" accent="#FF85C0" y={6.6} scale={1.04} />
      </group>

      {/* 5. COZY CAMPFIRE (Shape Key MorphBake Animation, CC-BY-4.0) + LOG BENCHES */}
      <group position={[WORLD_LANDMARKS.campfire.x, fY, WORLD_LANDMARKS.campfire.z]}>
        <CozyCampfire glowTex={glowTex} />
        <EventFloatingSign title="FAREWELL FIRE" accent="#FF9E44" y={4.8} />

        {/* Two cozy wooden log benches */}
        <mesh position={[-2.25, 0.34, 0.4]} rotation={[Math.PI / 2, 0, 0.25]} castShadow receiveShadow>
          <cylinderGeometry args={[0.34, 0.34, 2.3, 10]} />
          <meshStandardMaterial color="#9E6E46" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[0.4, 0.34, -2.35]} rotation={[0, 0.2, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[0.34, 0.34, 2.3, 10]} />
          <meshStandardMaterial color="#9E6E46" roughness={0.9} flatShading />
        </mesh>
      </group>

      {/* 6. COPPER ROBOT GUIDE SKY DESK (faces Big Ben center!) */}
      <group
        position={[WORLD_LANDMARKS.skyWriteEasel.x, eY, WORLD_LANDMARKS.skyWriteEasel.z]}
        rotation={[0, Math.atan2(-WORLD_LANDMARKS.skyWriteEasel.x, -WORLD_LANDMARKS.skyWriteEasel.z), 0]}
      >
        <CopperRobotSkyDesk />
        <EventFloatingSign title="SKY DESK" accent="#7CE8FF" y={4.4} scale={0.78} />
        {/* Render drawn strokes floating high in the sky above the desk (hidden on title hero!) */}
        {mode !== 'title' && skyStrokes.map((st, si) => (
          <SkyStrokeLine key={si} points={st.points} />
        ))}
      </group>

      {/* 7. LANTERN LAUNCH TABLE (faces Big Ben center!) */}
      <group
        position={[WORLD_LANDMARKS.lanternTable.x, ltY, WORLD_LANDMARKS.lanternTable.z]}
        rotation={[0, Math.atan2(-WORLD_LANDMARKS.lanternTable.x, -WORLD_LANDMARKS.lanternTable.z), 0]}
      >
        <EventFloatingSign title="MAKE A PROMISE" accent="#FFE07A" y={4.5} scale={0.88} />
        <mesh position={[0, 0.82, 0]} castShadow>
          <boxGeometry args={[2.5, 0.14, 1.2]} />
          <meshStandardMaterial color="#9E734B" roughness={0.82} />
        </mesh>
        {[[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.4, lz]} castShadow>
            <boxGeometry args={[0.12, 0.8, 0.12]} />
            <meshStandardMaterial color="#6B4428" />
          </mesh>
        ))}
        {/* Frame arch + glowing hanging lanterns */}
        {[-1.35, 1.35].map((px, i) => (
          <mesh key={i} position={[px, 1.55, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.07, 3.1, 8]} />
            <meshStandardMaterial color="#6B4428" />
          </mesh>
        ))}
        <mesh position={[0, 3.05, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 2.8, 8]} />
          <meshStandardMaterial color="#6B4428" />
        </mesh>
        {[-0.65, 0, 0.65].map((lx, i) => (
          <mesh key={i} position={[lx, 1.15, 0]}>
            <cylinderGeometry args={[0.19, 0.15, 0.44, 10]} />
            <meshBasicMaterial color="#FFE291" />
          </mesh>
        ))}
      </group>

      {/* 8. WISH BALLOONS CRATE — replaced with supplied colorful_balloons.zip GLB! */}
      <group position={[WORLD_LANDMARKS.wishBalloons.x, wbY, WORLD_LANDMARKS.wishBalloons.z]}>
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.72, 0.92]} />
          <meshStandardMaterial color="#8A5733" roughness={0.85} />
        </mesh>
        <WishBalloonsModel poppedCount={wishBalloonsPopped.length} />
        <EventFloatingSign title="MAKE A WISH" accent="#FF74B8" y={5.2} scale={1.04} />
      </group>

      {/* 9. CHINESE FIREWORKS SHOP (faces Big Ben center!) */}
      <group
        position={[WORLD_LANDMARKS.fireworkRack.x, fwY, WORLD_LANDMARKS.fireworkRack.z]}
        rotation={[0, Math.atan2(-WORLD_LANDMARKS.fireworkRack.x, -WORLD_LANDMARKS.fireworkRack.z), 0]}
      >
        <ChineseFireworksShop glowTex={glowTex} />
        <EventFloatingSign title="FIREWORKS SHOP" accent="#FFD452" y={8.2} scale={1.06} />
      </group>

      {/* 10. 8 POLAROID MEMORY STANDS */}
      {memories.map((mem) => (
        <PolaroidStand
          key={mem.id}
          memory={mem}
          viewed={viewedMemories.includes(mem.id)}
          customUrl={polaroidCustomImages[mem.id]}
          glowTex={glowTex}
        />
      ))}

      {/* 11. 5 COLLECTIBLE GOLDEN STARS w/ soft sky beams (hidden on title & pier_bench close-up!) */}
      {mode !== 'title' && mode !== 'pier_bench' && stars.map((s, idx) => {
        if (foundStars.includes(s.id)) return null;
        const y = getTerrainHeight(s.x, s.z);
        return (
          <group key={s.id} position={[s.x, y, s.z]}>
            <mesh ref={(el) => { starRefs.current[idx] = el; }} position={[0, 1.05, 0]}>
              <octahedronGeometry args={[0.42, 0]} />
              <meshStandardMaterial color="#FFE27A" emissive="#FFCC40" emissiveIntensity={1.8} roughness={0.2} />
            </mesh>
            {/* Soft glowing tapered vertical starlight beam visible across the island */}
            <mesh position={[0, 6.5, 0]}>
              <cylinderGeometry args={[0.04, 0.28, 12.5, 12, 1, true]} />
              <meshBasicMaterial color="#FFF3C4" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
            <mesh position={[0, 2.2, 0]}>
              <cylinderGeometry args={[0.14, 0.36, 3.6, 12, 1, true]} />
              <meshBasicMaterial color="#FFE9A8" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
            <sprite position={[0, 1.05, 0]} scale={[2.6, 2.6, 1]}>
              <spriteMaterial map={glowTex} color="#FFE484" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
            </sprite>
          </group>
        );
      })}
    </group>
  );
}

const PUB_PHOTO_STAND_URL = '/models/props/photo_stand/pub_photo_stand.glb';
useGLTF.preload(PUB_PHOTO_STAND_URL);

function PolaroidStand({
  memory,
  viewed,
  customUrl,
}: {
  memory: PolaroidMemory;
  viewed: boolean;
  customUrl?: string;
  glowTex: THREE.CanvasTexture;
}) {
  const { scene } = useGLTF(PUB_PHOTO_STAND_URL);
  const standModel = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat) mat.envMapIntensity = 0.6;
      }
    });
    return clone;
  }, [scene]);

  const tex = useMemo(() => getPolaroidTexture(memory, customUrl), [memory, customUrl]);
  useEffect(() => () => tex.dispose(), [tex]);

  // 4-point slope grounding so base rests cleanly without floating or sinking
  const yC = getTerrainHeight(memory.x, memory.z);
  const y = Math.min(
    yC,
    getTerrainHeight(memory.x - 0.4, memory.z),
    getTerrainHeight(memory.x + 0.4, memory.z),
  );

  return (
    <group position={[memory.x, y, memory.z]} rotation={[0, memory.rotY, 0]} name={`photo_stand_${memory.id}`}>
      {/* Subtle ground ring until viewed */}
      {!viewed && (
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.05, 1.2, 32]} />
          <meshBasicMaterial color="#FFE49E" transparent opacity={0.72} />
        </mesh>
      )}

      {/* Supplied pub.zip Photo Stand GLB (shared cached geometry & materials) */}
      <primitive object={standModel} position={[0, 0, 0]} />

      {/* FRONT display surface (+Z) — same selected photo, crisp readable orientation */}
      <mesh position={[0.02, 1.38, 0.132]}>
        <planeGeometry args={[1.32, 1.88]} />
        <meshStandardMaterial
          map={tex}
          emissive="#FFF5E6"
          emissiveMap={tex}
          emissiveIntensity={0.22}
          roughness={0.55}
        />
      </mesh>

      {/* REAR display surface (-Z) — EXACT SAME texture, rotated π around Y so NEVER mirrored or blank! */}
      <mesh position={[0.02, 1.38, -0.132]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.32, 1.88]} />
        <meshStandardMaterial
          map={tex}
          emissive="#FFF5E6"
          emissiveMap={tex}
          emissiveIntensity={0.22}
          roughness={0.55}
        />
      </mesh>
    </group>
  );
}

function SkyStrokeLine({ points }: { points: [number, number][] }) {
  const skyReveal = useWorldStore((s) => s.skyReveal);
  const pts3 = useMemo<[number, number, number][]>(
    () => points.map(([px, py]) => [px * 5.2, 10.5 + py * 4.4, -4.5]),
    [points],
  );
  const visibleCount = Math.max(2, Math.floor(pts3.length * skyReveal));
  const shown = pts3.slice(0, visibleCount);
  const head = shown[shown.length - 1];
  if (pts3.length < 2) return null;
  return (
    <group>
      <Line points={shown} color="#FFF8E8" lineWidth={7} transparent opacity={0.98} />
      <Line points={shown} color="#FFD98E" lineWidth={16} transparent opacity={0.34} />
      {skyReveal < 0.99 && head && (
        <mesh position={head}>
          <sphereGeometry args={[0.38, 12, 12]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      )}
    </group>
  );
}
