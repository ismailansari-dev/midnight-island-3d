import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getGlowTexture } from '../utils/textures';
import { getTerrainHeight, WORLD_LANDMARKS } from './layout';
import { useWorldStore } from '../store/useWorldStore';
import { ChibiAvatar } from '../characters/ChibiAvatar';
import { MidnightBalloonModel } from './MidnightBalloonModel';
import { WoodenBoatModel } from './WoodenBoatModel';
import { EventFloatingSign } from './EventFloatingSign';

/**
 * The two signature interactive rides matching `gameplay_058`, `gameplay_063`, `gameplay_081`, `cinematic_008`, `cinematic_026`:
 *   1. Hot Air Balloon soaring high above the Clock Tower & ocean
 *   2. Moonlit Teal Rowboat lined with warm string-light bulbs sailing around the island
 */
export function Rides({
  balloonGroupRef,
  boatGroupRef,
}: {
  balloonGroupRef: React.MutableRefObject<THREE.Group | null>;
  boatGroupRef: React.MutableRefObject<THREE.Group | null>;
}) {
  const glowTex = useMemo(() => getGlowTexture(), []);

  const mode = useWorldStore((s) => s.mode);
  const cinematicElapsed = useWorldStore((s) => s.cinematicElapsed);
  const avatar = useWorldStore((s) => s.avatar);
  const playerName = useWorldStore((s) => s.playerName);
  const partnerName = useWorldStore((s) => s.partnerName);

  const balloonY = getTerrainHeight(WORLD_LANDMARKS.hotAirBalloon.x, WORLD_LANDMARKS.hotAirBalloon.z);
  const ridingBalloon = mode === 'balloon_ride' || (mode === 'cinematic' && cinematicElapsed >= 24.5 && cinematicElapsed < 27.6);
  const ridingBoat = mode === 'boat_ride' || (mode === 'cinematic' && cinematicElapsed >= 6.5 && cinematicElapsed < 8.6);

  const rideTRef = useRef(0);
  const rideStartRef = useRef<number | null>(null);
  const prevRideActiveRef = useRef(false);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const isRide = mode === 'balloon_ride' || mode === 'boat_ride';
    if (isRide && !prevRideActiveRef.current) {
      rideStartRef.current = t;
      rideTRef.current = 0;
    } else if (!isRide && prevRideActiveRef.current) {
      rideStartRef.current = null;
    }
    prevRideActiveRef.current = isRide;
    rideTRef.current += dt;

    if (balloonGroupRef.current) {
      if (ridingBalloon) {
        // 90-second weaving flight path: dips close to cottages & Big Ben (11.5 m), then soars into the starry sky (26.5 m)!
        const elapsed = mode === 'cinematic' ? (cinematicElapsed - 24.5) * 4.0 : rideTRef.current;
        const progress = (elapsed % 90) / 90;
        const startAngle = Math.atan2(WORLD_LANDMARKS.hotAirBalloon.z, WORLD_LANDMARKS.hotAirBalloon.x);
        const angle = startAngle + progress * Math.PI * 2;
        const radiusWave = 36.0 + Math.sin(angle * 3.0) * 11.0; // weaves close to houses (25m) & out over ocean (47m)
        const rx = Math.cos(angle) * radiusWave;
        const rz = Math.sin(angle) * (radiusWave - 2.0);
        const ry = 17.5 + Math.sin(progress * Math.PI * 4.0) * 6.5 + Math.sin(t * 0.6) * 0.8;
        balloonGroupRef.current.position.set(rx, ry, rz);
        balloonGroupRef.current.rotation.y = -angle + Math.PI * 0.5 + Math.sin(t * 0.35) * 0.12;
      } else {
        balloonGroupRef.current.position.set(
          WORLD_LANDMARKS.hotAirBalloon.x,
          balloonY + 0.35 + Math.sin(t * 1.1) * 0.14,
          WORLD_LANDMARKS.hotAirBalloon.z,
        );
        balloonGroupRef.current.rotation.y = Math.sin(t * 0.2) * 0.08;
      }
    }

    if (boatGroupRef.current) {
      if (ridingBoat) {
        // 90-second scenic shoreline cruise weaving between close beach lanterns and deep moonlit ocean!
        const elapsed = mode === 'cinematic' ? (cinematicElapsed - 6.5) * 4.0 : rideTRef.current;
        const progress = (elapsed % 90) / 90;
        const startAngle = Math.atan2(63.8, -41.8);
        const angle = startAngle - progress * Math.PI * 2;
        const waveR = 84.0 + Math.sin(angle * 2.0) * 7.0;
        const bx = Math.cos(angle) * waveR;
        const bz = Math.sin(angle) * (waveR - 3.0);
        boatGroupRef.current.position.set(bx, -0.36 + Math.sin(t * 2.1) * 0.06, bz);
        const tx = Math.sin(angle) * waveR;
        const tz = -Math.cos(angle) * (waveR - 3.0);
        boatGroupRef.current.rotation.y = Math.atan2(tx, tz);
        boatGroupRef.current.rotation.z = Math.sin(t * 1.8) * 0.032;
      } else {
        boatGroupRef.current.position.set(-41.8, -0.38 + Math.sin(t * 1.8) * 0.05, 63.8);
        boatGroupRef.current.rotation.y = -0.35;
        boatGroupRef.current.rotation.z = Math.sin(t * 1.4) * 0.025;
      }
    }
  });

  const partnerAvatar = avatar === 'alex' ? 'maya' : 'alex';

  return (
    <group>
      {/* Static white Hot Air Balloon Launchpad removed — balloon rests directly over natural ground */}

      {/* Movable Hot Air Balloon — replaced with supplied free_baloons_lp.zip GLB! */}
      <group ref={balloonGroupRef} position={[WORLD_LANDMARKS.hotAirBalloon.x, balloonY + 0.35, WORLD_LANDMARKS.hotAirBalloon.z]}>
        <MidnightBalloonModel glowTex={glowTex} />
        {!ridingBalloon && <EventFloatingSign title="HOT AIR BALLOON" accent="#5CE1E6" y={10.8} scale={1.12} />}
        {/* Avatars standing cleanly INSIDE the genuinely hollowed original basket */}
        {ridingBalloon && (
          <>
            <group position={[-0.34, 0.28, 0.02]} rotation={[0, 0.15, 0]}>
              <ChibiAvatar avatar={avatar} anim="idle" name={playerName} hideTag />
            </group>
            <group position={[0.34, 0.28, 0.02]} rotation={[0, -0.15, 0]}>
              <ChibiAvatar avatar={partnerAvatar} anim="idle" name={partnerName} hideTag />
            </group>
          </>
        )}
      </group>

      {/* Movable Wooden Boat — replaced with supplied Quixel Megascans wooden_boat.glb! */}
      <group ref={boatGroupRef} position={[-41.8, -0.38, 63.8]}>
        <WoodenBoatModel />
        {/* Twin timber fairy-light poles */}
        {[-1.55, 1.55].map((pz, i) => (
          <mesh key={i} position={[0, 1.35, pz]} castShadow>
            <cylinderGeometry args={[0.05, 0.06, 2.2, 8]} />
            <meshStandardMaterial color="#6D4428" />
          </mesh>
        ))}
        {/* Overhead fairy string lights + rim lights along boat edge */}
        {[-1.0, -0.5, 0, 0.5, 1.0].map((lz, i) => (
          <group key={i}>
            <mesh position={[0, 2.35 - Math.abs(lz) * 0.15, lz]}>
              <sphereGeometry args={[0.085, 8, 8]} />
              <meshBasicMaterial color="#FFF3C8" />
            </mesh>
            <mesh position={[-0.86, 0.58, lz * 1.1]}>
              <sphereGeometry args={[0.065, 8, 8]} />
              <meshBasicMaterial color="#FFF6DC" />
            </mesh>
            <mesh position={[0.86, 0.58, lz * 1.1]}>
              <sphereGeometry args={[0.065, 8, 8]} />
              <meshBasicMaterial color="#FFF6DC" />
            </mesh>
          </group>
        ))}
        {/* Bow lantern glow */}
        <sprite position={[0, 2.4, -1.5]} scale={[1.8, 1.8, 1]}>
          <spriteMaterial map={glowTex} color="#FFE49F" transparent opacity={0.78} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
        {ridingBoat && (
          <>
            <group position={[-0.36, 0.35, 0.18]} rotation={[0, 0.2, 0]}>
              <ChibiAvatar avatar={avatar} anim="sit" name={playerName} hideTag />
            </group>
            <group position={[0.36, 0.35, 0.18]} rotation={[0, -0.2, 0]}>
              <ChibiAvatar avatar={partnerAvatar} anim="sit" name={partnerName} hideTag />
            </group>
          </>
        )}
      </group>
    </group>
  );
}
