import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getCollageBallTexture, getGlowTexture, getPolaroidTexture } from '../utils/textures';
import { useWorldStore } from '../store/useWorldStore';
import { getTerrainHeight, WORLD_LANDMARKS } from './layout';

/**
 * Hero Landmark — Big Ben Clock Tower (CC-BY-4.0, ManySince910, Sketchfab)
 * Loaded from normalized Blender 5.3 GLB (`/models/landmarks/big-ben/big_ben.glb`):
 *   - Height: 23.5 m, Base: 4.16 × 4.16 m, Y_min = 0.000 (flush on Central Plaza!)
 *   - Clock belfry flare at H = 14.57 m (span 4.14 × 4.14 m) with 4 animated golden hands
 *   - Architectural warm uplights + spacious r = 12.8 m circular stone plaza
 *   - Signature spinning Photo-Collage Disco Ball at spire tip + full 10s Midnight Countdown
 *
 * Old procedural `/models/clock_tower.glb` has been completely REMOVED.
 */
export function ClockTower() {
  const { scene: bigBenGltf } = useGLTF('/models/landmarks/big-ben/big_ben.glb');
  const towerModel = useMemo(() => {
    const clone = bigBenGltf.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = (m.material as THREE.MeshStandardMaterial).clone();
        mat.roughness = 0.78;
        mat.metalness = 0.08;
        mat.envMapIntensity = 0.65;
        m.material = mat;
      }
    });
    return clone;
  }, [bigBenGltf]);

  const ballTex = useMemo(() => getCollageBallTexture(), []);
  const glowTex = useMemo(() => getGlowTexture(), []);

  const ballRef = useRef<THREE.Group>(null);
  const minuteHandRefs = useRef<(THREE.Group | null)[]>([]);
  const hourHandRefs = useRef<(THREE.Group | null)[]>([]);
  const secondHandRefs = useRef<(THREE.Group | null)[]>([]);

  // Realistic glowing Victorian Roman-numeral Big Ben clock dial texture
  const clockDialTex = useMemo(() => {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const cx = size / 2;
    const cy = size / 2;

    // Warm backlit alabaster glow gradient
    const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 240);
    bg.addColorStop(0, '#FFF8DF');
    bg.addColorStop(0.75, '#F2DFB3');
    bg.addColorStop(1, '#CEB07A');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 244, 0, Math.PI * 2);
    ctx.fill();

    // Outer bronze bezel & inner decorative Gothic ring
    ctx.strokeStyle = '#3B2F1E';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(cx, cy, 236, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#7A5E2A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 198, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 128, 0, Math.PI * 2);
    ctx.stroke();

    // 60 crisp minute tick marks
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = i % 5 === 0;
      const r0 = isHour ? 202 : 212;
      const r1 = 224;
      ctx.strokeStyle = '#1E1A14';
      ctx.lineWidth = isHour ? 6 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Crisp Roman numerals
    const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = '#191612';
    ctx.font = '700 42px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    numerals.forEach((n, i) => {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(n, cx + Math.cos(a) * 164, cy + Math.sin(a) * 164);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);
  const blueRingRef = useRef<THREE.Mesh>(null);
  const pinkRingRef = useRef<THREE.Mesh>(null);
  const bluePillarGroupRef = useRef<THREE.Group>(null);
  const pinkPillarGroupRef = useRef<THREE.Group>(null);
  const flyingCardsRef = useRef<THREE.Group>(null);
  const waypointRef = useRef<THREE.Mesh>(null);

  const countdownActive = useWorldStore((s) => s.countdownActive);
  const countdownElapsed = useWorldStore((s) => s.countdownElapsed);
  const mode = useWorldStore((s) => s.mode);
  const plazaDanceElapsed = useWorldStore((s) => s.plazaDanceElapsed);
  const cinematicElapsed = useWorldStore((s) => s.cinematicElapsed);
  const memories = useWorldStore((s) => s.memories);
  const polaroidCustomImages = useWorldStore((s) => s.polaroidCustomImages);
  const playerName = useWorldStore((s) => s.playerName);
  const remotePlayers = useWorldStore((s) => s.remotePlayers);
  const remoteList = Object.values(remotePlayers);
  const secondPlayerName = remoteList[0]?.name;

  const cardTextures = useMemo(
    () => memories.map((m) => getPolaroidTexture(m, polaroidCustomImages[m.id])),
    [memories, polaroidCustomImages],
  );

  const finaleTime = useMemo(() => {
    if (countdownActive) return countdownElapsed;
    if (mode === 'cinematic') {
      if (cinematicElapsed < 2.2) return 15.5;
      if (cinematicElapsed >= 15.5 && cinematicElapsed < 25.0) {
        return 7.0 + (cinematicElapsed - 15.5);
      }
    }
    return -1;
  }, [countdownActive, countdownElapsed, mode, cinematicElapsed]);

  const ballShattered = finaleTime >= 10.0;

  const heartSlots = useMemo(() => {
    const count = 20;
    return Array.from({ length: count }, (_, i) => {
      const t = (i / count) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.36;
      const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.34;
      return {
        x: hx,
        y: 12.6 + hy,
        z: 3.8 + Math.sin(i * 1.3) * 0.45,
        rotZ: Math.sin(i * 2.1) * 0.16,
      };
    });
  }, []);

  const plazaTiles = useMemo(() => {
    const n = 72;
    const r = 13.6;
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, rotY: -a };
    });
  }, []);

  const makeSparkText = (text: string, size = 140, color = '#FFF8E1') => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 220;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.shadowColor = '#FFD98E';
    ctx.shadowBlur = 24;
    ctx.fillStyle = color;
    ctx.font = `700 ${size}px "Cormorant Garamond", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(80 + Math.random() * 608, 45 + Math.random() * 130, 1.8 + Math.random() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const countdownTextures = useMemo(
    () => Array.from({ length: 10 }, (_, i) => makeSparkText(String(10 - i), 180)),
    [],
  );
  const tex2027 = useMemo(() => makeSparkText('2027', 168), []);
  const texNames = useMemo(
    () =>
      makeSparkText(
        secondPlayerName ? `${playerName}  ♥  ${secondPlayerName}` : `Happy New Year, ${playerName}!`,
        secondPlayerName ? 106 : 92,
        '#FFE8F1',
      ),
    [playerName, secondPlayerName],
  );

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (ballRef.current) {
      ballRef.current.rotation.y += dt * (finaleTime >= 0 && finaleTime < 10.0 ? 1.8 : 0.35);
      const drop = finaleTime >= 0 && finaleTime < 10.0 ? -finaleTime * 0.24 : 0;
      ballRef.current.position.y = 24.4 + drop + Math.sin(t * 1.4) * 0.08;
      ballRef.current.visible = !ballShattered;
    }

    if (waypointRef.current) {
      waypointRef.current.position.y = 3.15 + Math.sin(t * 3.0) * 0.22;
      waypointRef.current.rotation.y = t * 1.4;
    }

    // Realistic real-time clock hands pivoted from center axle (snaps to 12:00:00 during Midnight Countdown!)
    const now = new Date();
    const nearMidnight = finaleTime >= 0;
    const secSmooth = now.getSeconds() + now.getMilliseconds() / 1000;
    const minSmooth = now.getMinutes() + secSmooth / 60;
    const hrSmooth = (now.getHours() % 12) + minSmooth / 60;
    const secAngle = nearMidnight ? 0 : -(secSmooth / 60) * Math.PI * 2;
    const minAngle = nearMidnight ? 0 : -(minSmooth / 60) * Math.PI * 2;
    const hrAngle = nearMidnight ? 0 : -(hrSmooth / 12) * Math.PI * 2;
    secondHandRefs.current.forEach((s) => { if (s) s.rotation.z = secAngle; });
    minuteHandRefs.current.forEach((m) => { if (m) m.rotation.z = minAngle; });
    hourHandRefs.current.forEach((h) => { if (h) h.rotation.z = hrAngle; });

    const mergeP = mode === 'plaza_dance' ? Math.min(1, Math.max(0, (plazaDanceElapsed - 1.5) / 2.2)) : 0;
    if (bluePillarGroupRef.current) {
      bluePillarGroupRef.current.position.x = THREE.MathUtils.lerp(WORLD_LANDMARKS.danceRingBlue.x, 0, mergeP);
      bluePillarGroupRef.current.visible = mergeP < 0.96;
    }
    if (pinkPillarGroupRef.current) {
      pinkPillarGroupRef.current.position.x = THREE.MathUtils.lerp(WORLD_LANDMARKS.danceRingPink.x, 0, mergeP);
      const scaleMerged = 1 + mergeP * 0.45;
      pinkPillarGroupRef.current.scale.set(scaleMerged, 1 + mergeP * 0.5, scaleMerged);
    }
    if (blueRingRef.current) {
      const s = 1 + Math.sin(t * 2.2) * 0.05;
      blueRingRef.current.scale.set(s, 1, s);
    }
    if (pinkRingRef.current) {
      const s = 1 + Math.sin(t * 2.2 + 1.5) * 0.05;
      pinkRingRef.current.scale.set(s, 1, s);
    }

    if (flyingCardsRef.current) {
      flyingCardsRef.current.visible = ballShattered;
      if (ballShattered) {
        const p = Math.min(1, (finaleTime - 10.0) / 1.6);
        const ease = 1 - Math.pow(1 - p, 3);
        flyingCardsRef.current.children.forEach((child, idx) => {
          const slot = heartSlots[idx];
          if (!slot) return;
          const startX = Math.sin(idx * 2.4) * 1.2;
          const startY = 22.0;
          const startZ = Math.cos(idx * 2.4) * 1.2;
          const wobble = Math.sin(t * 1.6 + idx * 0.7) * 0.14;
          child.position.set(
            THREE.MathUtils.lerp(startX, slot.x, ease),
            THREE.MathUtils.lerp(startY, slot.y, ease) + wobble,
            THREE.MathUtils.lerp(startZ, slot.z, ease),
          );
          child.rotation.z = THREE.MathUtils.lerp((idx % 2 === 0 ? 2.5 : -2.5), slot.rotZ, ease);
          child.rotation.y = (1 - ease) * Math.PI * 2;
        });
      }
    }
  });

  const baseY = getTerrainHeight(0, 0);
  const countIdx = finaleTime >= 0 && finaleTime < 10.0 ? Math.min(9, Math.floor(finaleTime)) : -1;
  const showCountTex = countIdx >= 0 ? countdownTextures[countIdx] : null;

  return (
    <group position={[0, baseY, 0]}>
      {/* Big Ben Clock Tower GLB (23.5 m tall, Y_min = 0, seated directly on natural island grassland!) */}
      <group position={[0, 0.0, 0]}>
        <primitive object={towerModel} />

        {/* 4 Realistic Illuminated Real-Time Working Watches on Big Ben (H = 14.55 m) */}
        {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((rot, idx) => (
          <group key={idx} rotation={[0, rot, 0]} position={[0, 14.55, 0]}>
            <group position={[0, 0, 2.09]}>
              {/* Illuminated Roman-numeral dial */}
              <mesh position={[0, 0, 0]}>
                <circleGeometry args={[1.38, 40]} />
                <meshBasicMaterial map={clockDialTex} toneMapped={false} />
              </mesh>
              {/* Gold outer bezel torus */}
              <mesh position={[0, 0, 0.015]}>
                <torusGeometry args={[1.39, 0.065, 10, 40]} />
                <meshStandardMaterial color="#C89B3B" metalness={0.78} roughness={0.28} />
              </mesh>
              {/* Hour Hand (pivoted cleanly from center axle!) */}
              <group ref={(el) => { hourHandRefs.current[idx] = el; }} position={[0, 0, 0.04]}>
                <mesh position={[0, 0.31, 0]}>
                  <boxGeometry args={[0.11, 0.72, 0.035]} />
                  <meshStandardMaterial color="#181A20" roughness={0.4} metalness={0.35} />
                </mesh>
              </group>
              {/* Minute Hand (pivoted cleanly from center axle!) */}
              <group ref={(el) => { minuteHandRefs.current[idx] = el; }} position={[0, 0, 0.065]}>
                <mesh position={[0, 0.46, 0]}>
                  <boxGeometry args={[0.072, 1.04, 0.032]} />
                  <meshStandardMaterial color="#181A20" roughness={0.35} metalness={0.35} />
                </mesh>
              </group>
              {/* Smooth Sweeping Second Hand (crimson with counterweight tail!) */}
              <group ref={(el) => { secondHandRefs.current[idx] = el; }} position={[0, 0, 0.09]}>
                <mesh position={[0, 0.42, 0]}>
                  <boxGeometry args={[0.028, 1.24, 0.02]} />
                  <meshBasicMaterial color="#D63232" />
                </mesh>
              </group>
              {/* Center brass pin cap */}
              <mesh position={[0, 0, 0.11]}>
                <sphereGeometry args={[0.09, 12, 12]} />
                <meshStandardMaterial color="#E6BE58" metalness={0.8} roughness={0.2} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Warm architectural facade uplights around Big Ben's Gothic base & clock belfry */}
        <pointLight position={[0, 14.6, 5.2]} color="#FFE2A8" intensity={18} distance={18} decay={1.6} />
        <pointLight position={[0, 14.6, -5.2]} color="#FFE2A8" intensity={14} distance={16} decay={1.6} />
      </group>

      {/* Gentle Golden Waypoint Chevron on Entrance Plaza in Explore Mode */}
      {mode === 'explore' && (
        <mesh ref={waypointRef} position={[0, 3.15, 10.6]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.42, 0.72, 3]} />
          <meshStandardMaterial color="#FFE28F" emissive="#FFCC55" emissiveIntensity={1.6} roughness={0.3} />
        </mesh>
      )}

      {/* Brilliant Star Tip atop Big Ben Spire */}
      <mesh position={[0, 23.85, 0]}>
        <sphereGeometry args={[0.22, 12, 12]} />
        <meshBasicMaterial color={[2.5, 2.2, 1.6]} toneMapped={false} />
      </mesh>
      <sprite position={[0, 23.85, 0]} scale={[2.6, 2.6, 1]}>
        <spriteMaterial map={glowTex} color="#FFF3CC" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>

      {/* Signature Photo-Collage Disco Ball above Big Ben Spire */}
      <group ref={ballRef} position={[0, 24.4, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[1.65, 28, 20]} />
          <meshStandardMaterial
            map={ballTex}
            emissive="#FFEEC9"
            emissiveMap={ballTex}
            emissiveIntensity={1.02}
            roughness={0.22}
            metalness={0.14}
          />
        </mesh>
        <mesh scale={1.018}>
          <sphereGeometry args={[1.65, 12, 8]} />
          <meshBasicMaterial color="#FAF4E6" wireframe transparent opacity={0.68} />
        </mesh>
      </group>

      {/* Giant Countdown Numeral */}
      {showCountTex && (
        <sprite position={[-4.2, 18.5, 2.6]} scale={[4.8, 2.2, 1]}>
          <spriteMaterial map={showCountTex} transparent depthWrite={false} />
        </sprite>
      )}

      {/* Shattering Polaroid Heart Cards */}
      <group ref={flyingCardsRef} visible={false}>
        {heartSlots.map((_, idx) => (
          <mesh key={idx}>
            <planeGeometry args={[1.25, 1.48]} />
            <meshBasicMaterial map={cardTextures[idx % cardTextures.length]} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>

      {/* Glowing Skywriting "2027" + Editable Couple Names */}
      {ballShattered && (
        <>
          <sprite position={[0, 19.5, 2.4]} scale={[11.2, 3.2, 1]}>
            <spriteMaterial map={tex2027} transparent depthWrite={false} />
          </sprite>
          {finaleTime >= 12.2 && (
            <sprite position={[0, 21.8, 2.4]} scale={[11.8, 3.3, 1]}>
              <spriteMaterial map={texNames} transparent depthWrite={false} />
            </sprite>
          )}
        </>
      )}

      {/* Warm golden plaza fill light */}
      <pointLight position={[0, 4.8, 7.2]} color="#FFD696" intensity={18} distance={28} decay={1.7} />
    </group>
  );
}

useGLTF.preload('/models/landmarks/big-ben/big_ben.glb');
