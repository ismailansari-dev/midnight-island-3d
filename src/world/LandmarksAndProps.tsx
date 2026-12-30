import { useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { COTTAGES, getTerrainHeight, SCENIC_BENCHES, WORLD_LANDMARKS } from './layout';
import { getGlowTexture } from '../utils/textures';
import { TinyHouse } from './TinyHouse';

/**
 * Iteration 7 Rebuilt Architecture & Props:
 *  - 5 Coastal Cottages loaded from Blender 5.3 sculpted GLB (`/models/cottage.glb`) w/ subtle per-cottage color tints
 *  - Grand 2026 Balloon Arch matching live AlwaysYou (`02_explore_r2_vp.png`): big matte-satin balloon clusters at the
 *    pillar bases, thick festive arch balloons overhead, and a HUGE glowing golden serif "2026" sign that blooms cleanly!
 *  - Catenary fairy string-light wires w/ warm blooming bulbs & dainty pennants
 *  - Both East Sunrise Pier (curved lanterns, rope, bench, crate) AND West boardwalk pier extending into the sea!
 *  - Warm golden streetlamp point light pools illuminating grass and stone paths
 */
export function LandmarksAndProps() {
  const glowTex = useMemo(() => getGlowTexture(), []);
  // Real CC0 Poly Haven weathered_brown_planks PBR maps for piers & boardwalks
  const [woodDiff, woodNor, woodRough] = useTexture([
    '/textures/wood_diff.jpg',
    '/textures/wood_nor.jpg',
    '/textures/wood_rough.jpg',
  ]);
  useMemo(() => {
    for (const t of [woodDiff, woodNor, woodRough]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1, 4);
      t.anisotropy = 4;
    }
    woodDiff.colorSpace = THREE.SRGBColorSpace;
  }, [woodDiff, woodNor, woodRough]);

  // Open shoulder-bouquet Balloon Arch matching live AlwaysYou (leaves center wide open for glowing "2026"!)
  const archBalloons = useMemo(() => {
    const colors = ['#9F3147', '#C99E3D', '#1F7A78', '#3B5EA8', '#6B4E8A', '#DDD5C7', '#B56340'];
    const items: { pos: [number, number, number]; r: number; col: string }[] = [];
    const steps = 32;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Leave upper center arch (0.34..0.66) open so giant glowing "2026" stands cleanly above the Clock Tower!
      if (t > 0.34 && t < 0.66) continue;
      const a = Math.PI * (1 - t);
      const cx = Math.cos(a) * 3.35;
      const cy = 2.0 + Math.sin(a) * 3.05;
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      for (let j = 0; j < 3; j++) {
        const spiral = i * 1.15 + (j * Math.PI * 2) / 3;
        const rad = 0.28;
        items.push({
          pos: [
            cx + nx * Math.cos(spiral) * rad,
            cy + ny * Math.cos(spiral) * rad,
            Math.sin(spiral) * rad,
          ],
          r: 0.32 + ((i + j) % 2) * 0.055,
          col: colors[(i + j) % colors.length],
        });
      }
    }
    return items;
  }, []);

  // Large matte-satin balloon clusters hugging the bases of BOTH arch pillars (exact match to original!)
  const pillarBaseBalloons = useMemo(
    () => [
      { pos: [-0.42, 0.56, 0.32], r: 0.34, col: '#9F3147' },
      { pos: [0.36, 0.62, 0.36], r: 0.36, col: '#C99E3D' },
      { pos: [-0.15, 0.88, 0.42], r: 0.30, col: '#DDD5C7' },
      { pos: [0.22, 1.02, 0.32], r: 0.28, col: '#40539C' },
      { pos: [-0.46, 0.96, 0.08], r: 0.32, col: '#1F7A78' },
      { pos: [0.46, 0.46, -0.05], r: 0.28, col: '#6B4E8A' },
    ],
    [],
  );

  // Huge softly blooming golden serif "2026" banner hanging right in the Balloon Arch!
  const archYearTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 240;
    const ctx = canvas.getContext('2d')!;
    ctx.shadowColor = '#FFCF70';
    ctx.shadowBlur = 32;
    ctx.fillStyle = '#FFF7DC';
    ctx.font = '700 176px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2026', 384, 126);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  const archY = getTerrainHeight(WORLD_LANDMARKS.balloonArch.x, WORLD_LANDMARKS.balloonArch.z);

  return (
    <group>
      {/* 10 Residential Tiny Houses (5 replaced originals + 5 new village/coastal/garden houses) */}
      {COTTAGES.map((c) => (
        <TinyHouse
          key={c.id}
          position={[c.x, c.z]}
          rotY={c.rotY}
          scale={'scale' in c ? (c as { scale: number }).scale : 1.0}
          glowTex={glowTex}
        />
      ))}

      {/* Grand Matte-Satin Spiral 2026 Balloon Arch */}
      <group position={[WORLD_LANDMARKS.balloonArch.x, archY, WORLD_LANDMARKS.balloonArch.z]}>
        {[-3.15, 3.15].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.62, 0.72, 0.28, 20]} />
              <meshStandardMaterial color="#9E978B" roughness={0.9} />
            </mesh>
            {[0, 1, 2, 3, 4].map((seg) => (
              <mesh key={seg} position={[0, 0.45 + seg * 0.36, 0]} castShadow>
                <cylinderGeometry args={[0.21, 0.21, 0.36, 16]} />
                <meshStandardMaterial color={seg % 2 === 0 ? '#18676D' : '#D9D3C7'} roughness={0.6} />
              </mesh>
            ))}
            {/* Base balloon bouquet hugging each pillar! */}
            {pillarBaseBalloons.map((b, bi) => (
              <mesh
                key={bi}
                position={[i === 0 ? b.pos[0] : -b.pos[0], b.pos[1], b.pos[2]]}
                castShadow
              >
                <sphereGeometry args={[b.r, 14, 12]} />
                <meshStandardMaterial color={b.col} roughness={0.44} metalness={0.04} />
              </mesh>
            ))}
          </group>
        ))}
        {archBalloons.map((b, i) => (
          <mesh key={i} position={b.pos} castShadow>
            <sphereGeometry args={[b.r, 14, 12]} />
            <meshStandardMaterial color={b.col} roughness={0.42} metalness={0.04} />
          </mesh>
        ))}
        {/* Large warmly blooming golden serif "2026" sign framed cleanly in the open arch! */}
        <sprite position={[0, 4.65, 0.1]} scale={[5.0, 1.58, 1]}>
          <spriteMaterial map={archYearTex} color={[1.75, 1.52, 1.05]} transparent depthWrite={false} toneMapped={false} />
        </sprite>
        <sprite position={[0, 4.65, 0]} scale={[6.6, 2.3, 1]}>
          <spriteMaterial map={glowTex} color="#FFCF70" transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      </group>

      {/* Main North Wooden Pier ("The Sunrise Pier") — extended for 2.00x doubled island */}
      <group position={[3.68, -0.02, -49.2]}>
        <mesh position={[0, 0.22, -16.8]} receiveShadow castShadow>
          <boxGeometry args={[3.9, 0.22, 34.4]} />
          <meshStandardMaterial map={woodDiff} normalMap={woodNor} roughnessMap={woodRough} roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.22, -35.6]} receiveShadow castShadow>
          <cylinderGeometry args={[3.5, 3.5, 0.24, 8]} />
          <meshStandardMaterial map={woodDiff} normalMap={woodNor} roughnessMap={woodRough} roughness={0.84} />
        </mesh>
        {[-2.5, -8.5, -14.5, -20.5, -26.5, -32.5].map((pz, idx) => (
          <group key={idx} position={[0, 0, pz]}>
            {[-1.78, 1.78].map((px, si) => (
              <group key={si} position={[px, 0, 0]}>
                <mesh position={[0, 0.1, 0]} castShadow>
                  <cylinderGeometry args={[0.13, 0.15, 2.2, 12]} />
                  <meshStandardMaterial color="#452D1A" roughness={0.9} />
                </mesh>
                <mesh position={[0, 1.25, 0]}>
                  <sphereGeometry args={[0.16, 12, 12]} />
                  <meshBasicMaterial color={[1.9, 1.6, 1.0]} toneMapped={false} />
                </mesh>
                <sprite position={[0, 1.25, 0]} scale={[1.35, 1.35, 1]}>
                  <spriteMaterial map={glowTex} color="#FFD480" transparent opacity={0.52} blending={THREE.AdditiveBlending} depthWrite={false} />
                </sprite>
              </group>
            ))}
            {idx < 5 && (
              <>
                <CatenaryRope a={[-1.78, 0.85, 0]} b={[-1.78, 0.85, -6.0]} sag={0.28} radius={0.032} color="#9E8D6F" />
                <CatenaryRope a={[1.78, 0.85, 0]} b={[1.78, 0.85, -6.0]} sag={0.28} radius={0.032} color="#9E8D6F" />
              </>
            )}
          </group>
        ))}
        {[[-2.5, -36.2], [2.5, -36.2], [-1.85, -37.9], [1.85, -37.9]].map(([px, pz], i) => (
          <group key={i} position={[px, 0, pz]}>
            <mesh position={[0, 0.1, 0]} castShadow>
              <cylinderGeometry args={[0.125, 0.145, 2.2, 12]} />
              <meshStandardMaterial color="#452D1A" roughness={0.9} />
            </mesh>
            <mesh position={[0, 1.25, 0]}>
              <sphereGeometry args={[0.16, 12, 12]} />
              <meshBasicMaterial color={[1.9, 1.6, 1.0]} toneMapped={false} />
            </mesh>
            <sprite position={[0, 1.25, 0]} scale={[1.4, 1.4, 1]}>
              <spriteMaterial map={glowTex} color="#FFD480" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
            </sprite>
          </group>
        ))}
        <group position={[0, 0.34, -36.0]}>
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[1.95, 0.12, 0.58]} />
            <meshStandardMaterial color="#D6D1C7" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.78, -0.24]} castShadow>
            <boxGeometry args={[1.95, 0.46, 0.09]} />
            <meshStandardMaterial color="#C8C2B7" roughness={0.72} />
          </mesh>
          {[-0.82, 0.82].map((lx, i) => (
            <mesh key={i} position={[lx, 0.22, 0]}>
              <boxGeometry args={[0.12, 0.44, 0.52]} />
              <meshStandardMaterial color="#1D6870" />
            </mesh>
          ))}
        </group>
        <group position={[-1.2, 0.34, -33.0]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[0.7, 0.44, 0.54]} />
            <meshStandardMaterial color="#8E6C48" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.455, 0]} rotation={[-Math.PI / 2, 0, 0.18]}>
            <planeGeometry args={[0.38, 0.28]} />
            <meshBasicMaterial color="#FFF4DC" />
          </mesh>
        </group>
      </group>

      {/* Upgraded SW Rowboat Dock Bridge (stone entry plinths + curb rails + brass lantern halos + catenary ropes!) */}
      <group position={[-39.6, -0.08, 55.15]} rotation={[0.04, -0.32, 0]}>
        <mesh position={[0, 0, 0]} receiveShadow castShadow>
          <boxGeometry args={[3.2, 0.24, 13.6]} />
          <meshStandardMaterial map={woodDiff} normalMap={woodNor} roughnessMap={woodRough} roughness={0.86} />
        </mesh>
        {/* Solid wooden side curb rails */}
        {[-1.54, 1.54].map((cx, i) => (
          <mesh key={`curb_${i}`} position={[cx, 0.16, 0]} castShadow>
            <boxGeometry args={[0.14, 0.1, 13.6]} />
            <meshStandardMaterial color="#452D1A" roughness={0.82} />
          </mesh>
        ))}
        {/* Twin stone entry gateway plinths grounding the bridge into the beach sand */}
        {[-1.46, 1.46].map((sx, i) => (
          <mesh key={`boat_plinth_${i}`} position={[sx, 0.28, -6.3]} castShadow receiveShadow>
            <boxGeometry args={[0.7, 0.85, 0.7]} />
            <meshStandardMaterial color="#8A857C" roughness={0.9} />
          </mesh>
        ))}
        {/* Mooring bollards + brass lantern posts + warm halos + catenary ropes */}
        {[-5.2, -1.7, 1.8, 5.4].map((pz, i) => (
          <group key={i} position={[0, 0, pz]}>
            {[-1.36, 1.36].map((px, j) => (
              <group key={j} position={[px, 0, 0]}>
                <mesh position={[0, -0.18, 0]} castShadow>
                  <cylinderGeometry args={[0.105, 0.13, 2.3, 10]} />
                  <meshStandardMaterial color="#452D1A" roughness={0.82} />
                </mesh>
                <mesh position={[0, 0.98, 0]}>
                  <cylinderGeometry args={[0.125, 0.125, 0.08, 10]} />
                  <meshStandardMaterial color="#C89B3B" metalness={0.65} roughness={0.32} />
                </mesh>
                <mesh position={[0, 1.14, 0]}>
                  <sphereGeometry args={[0.145, 10, 10]} />
                  <meshBasicMaterial color={[1.95, 1.6, 1.02]} toneMapped={false} />
                </mesh>
                <sprite position={[0, 1.14, 0]} scale={[1.3, 1.3, 1]}>
                  <spriteMaterial map={glowTex} color="#FFD480" transparent opacity={0.48} blending={THREE.AdditiveBlending} depthWrite={false} />
                </sprite>
              </group>
            ))}
            {i < 3 && (
              <>
                <CatenaryRope a={[-1.36, 0.78, 0]} b={[-1.36, 0.78, 3.5]} sag={0.2} radius={0.03} color="#9E805C" />
                <CatenaryRope a={[1.36, 0.78, 0]} b={[1.36, 0.78, 3.5]} sag={0.2} radius={0.03} color="#9E805C" />
              </>
            )}
          </group>
        ))}
        {/* Wide boat boarding platform at the sea end */}
        <mesh position={[0, -0.02, 6.9]} receiveShadow castShadow>
          <boxGeometry args={[4.6, 0.24, 2.8]} />
          <meshStandardMaterial map={woodDiff} normalMap={woodNor} roughnessMap={woodRough} roughness={0.86} />
        </mesh>
      </group>

      {/* West Wooden Boardwalk Lookout Bridge (stone entry plinths + rope railings + warm lanterns + octagonal sea deck & bench!) */}
      <group position={[-71.2, -0.06, 32.6]} rotation={[0, 0.24, 0]}>
        {/* Main weathered plank bridge deck */}
        <mesh receiveShadow castShadow>
          <boxGeometry args={[18.8, 0.26, 3.2]} />
          <meshStandardMaterial map={woodDiff} normalMap={woodNor} roughnessMap={woodRough} roughness={0.86} />
        </mesh>
        {/* Solid side curb trim rails */}
        {[-1.55, 1.55].map((rz, idx) => (
          <mesh key={`trim_${idx}`} position={[0, 0.16, rz]} castShadow>
            <boxGeometry args={[18.8, 0.1, 0.14]} />
            <meshStandardMaterial color="#452D1A" roughness={0.8} />
          </mesh>
        ))}
        {/* Twin stone entry gateway plinths grounding bridge flush into the beach sand */}
        {[-1.48, 1.48].map((sz, i) => (
          <mesh key={`plinth_${i}`} position={[8.9, 0.28, sz]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.85, 0.72]} />
            <meshStandardMaterial color="#8A857C" roughness={0.9} />
          </mesh>
        ))}
        {/* Octagonal lookout deck at ocean tip */}
        <mesh position={[-8.6, 0.0, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[3.2, 3.35, 0.26, 8]} />
          <meshStandardMaterial map={woodDiff} normalMap={woodNor} roughnessMap={woodRough} roughness={0.85} />
        </mesh>
        {/* Sturdy pilings + rope railings + warm glowing lanterns with soft golden halos */}
        {[-7.6, -2.5, 2.5, 7.6].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            {[-1.36, 1.36].map((pz, j) => (
              <group key={j} position={[0, 0, pz]}>
                <mesh position={[0, -0.25, 0]} castShadow>
                  <cylinderGeometry args={[0.11, 0.14, 2.7, 10]} />
                  <meshStandardMaterial color="#452D1A" roughness={0.82} />
                </mesh>
                {/* Brass collar cap */}
                <mesh position={[0, 1.08, 0]}>
                  <cylinderGeometry args={[0.13, 0.13, 0.08, 10]} />
                  <meshStandardMaterial color="#C89B3B" metalness={0.65} roughness={0.32} />
                </mesh>
                {/* Glowing warm lantern bulb + soft halo */}
                <mesh position={[0, 1.24, 0]}>
                  <sphereGeometry args={[0.15, 12, 12]} />
                  <meshBasicMaterial color={[1.95, 1.6, 1.02]} toneMapped={false} />
                </mesh>
                <sprite position={[0, 1.24, 0]} scale={[1.35, 1.35, 1]}>
                  <spriteMaterial map={glowTex} color="#FFD480" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
                </sprite>
              </group>
            ))}
            {/* Continuous curved catenary rope railings connecting posts along both sides */}
            {i < 3 && (
              <>
                <CatenaryRope a={[0, 0.88, -1.36]} b={[5.1, 0.88, -1.36]} sag={0.22} radius={0.032} color="#9E805C" />
                <CatenaryRope a={[0, 0.88, 1.36]} b={[5.1, 0.88, 1.36]} sag={0.22} radius={0.032} color="#9E805C" />
              </>
            )}
          </group>
        ))}
        {/* Cozy Wooden Lookout Bench at the ocean end of the West Pier */}
        <group position={[-8.8, 0.13, 0]} rotation={[0, Math.PI * 0.5, 0]}>
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.05, 0.12, 0.58]} />
            <meshStandardMaterial color="#D6D1C7" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.78, -0.24]} castShadow receiveShadow>
            <boxGeometry args={[2.05, 0.46, 0.09]} />
            <meshStandardMaterial color="#C8C2B7" roughness={0.72} />
          </mesh>
          {[-0.84, 0.84].map((lx, k) => (
            <mesh key={k} position={[lx, 0.21, 0]}>
              <boxGeometry args={[0.12, 0.42, 0.5]} />
              <meshStandardMaterial color="#1D6870" />
            </mesh>
          ))}
        </group>
      </group>

      {/* Scenic Lookout Garden Benches across expanded districts */}
      {SCENIC_BENCHES.map((b, i) => (
        <group key={`bench_${i}`} position={[b.x, getTerrainHeight(b.x, b.z), b.z]} rotation={[0, b.rotY, 0]}>
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.85, 0.12, 0.56]} />
            <meshStandardMaterial color="#9E734B" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.78, -0.24]} castShadow>
            <boxGeometry args={[1.85, 0.42, 0.09]} />
            <meshStandardMaterial color="#8A613E" roughness={0.84} />
          </mesh>
          {[-0.78, 0.78].map((lx, li) => (
            <mesh key={li} position={[lx, 0.22, 0]} castShadow>
              <boxGeometry args={[0.12, 0.44, 0.5]} />
              <meshStandardMaterial color="#253244" roughness={0.62} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Old scattered outside poles, cross-plaza garlands & random streetlamps removed — replaced by StreetLighting.tsx */}
    </group>
  );
}

function CottageInstance({
  baseScene,
  position,
  rotY,
  wallColor,
  roofColor,
  glowTex,
}: {
  baseScene: THREE.Group;
  position: [number, number, number];
  rotY: number;
  wallColor: string;
  roofColor: string;
  glowTex: THREE.CanvasTexture;
}) {
  const model = useMemo(() => {
    const clone = baseScene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.name === 'CottageWall') {
          const m = mat.clone();
          m.color.set(wallColor);
          mesh.material = m;
        } else if (mat && mat.name === 'CottageRoof') {
          const m = mat.clone();
          m.color.set(roofColor);
          mesh.material = m;
        }
      }
    });
    return clone;
  }, [baseScene, wallColor, roofColor]);

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <primitive object={model} />
      <sprite position={[-1.42, 1.98, 1.38]} scale={[1.4, 1.4, 1]}>
        <spriteMaterial map={glowTex} color="#FFD480" transparent opacity={0.48} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
    </group>
  );
}

function CatenaryRope({
  a,
  b,
  sag,
  radius,
  color,
}: {
  a: [number, number, number];
  b: [number, number, number];
  sag: number;
  radius: number;
  color: string;
}) {
  const geo = useMemo(() => {
    const mid: THREE.Vector3 = new THREE.Vector3(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2 - sag,
      (a[2] + b[2]) / 2,
    );
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(...a),
      mid,
      new THREE.Vector3(...b),
    );
    return new THREE.TubeGeometry(curve, 12, radius, 6, false);
  }, [a, b, sag, radius]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  );
}

function FairyGarland({
  a,
  b,
  seed,
  glowTex,
}: {
  a: [number, number, number];
  b: [number, number, number];
  seed: number;
  glowTex: THREE.CanvasTexture;
}) {
  const penColors = ['#9F3147', '#C99E3D', '#1E7A78', '#3B5EA8', '#6D4E8F'];
  const sag = 0.65;

  const curve = useMemo(() => {
    const mid = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2);
    return new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), mid, new THREE.Vector3(...b));
  }, [a, b]);

  const wireGeo = useMemo(() => new THREE.TubeGeometry(curve, 16, 0.014, 5, false), [curve]);
  const wireRotY = Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2;

  const bulbCount = 9;
  const pts = useMemo(
    () => Array.from({ length: bulbCount }, (_, i) => curve.getPoint((i + 1) / (bulbCount + 1))),
    [curve],
  );

  const flagGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.085, 0);
    s.lineTo(0.085, 0);
    s.lineTo(0, -0.2);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, []);

  return (
    <group>
      <mesh geometry={wireGeo}>
        <meshBasicMaterial color="#1F2438" />
      </mesh>
      {pts.map((pt, i) => (
        <group key={i} position={[pt.x, pt.y, pt.z]}>
          <mesh position={[0, -0.025, 0]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshBasicMaterial color={[2.0, 1.72, 1.15]} toneMapped={false} />
          </mesh>
          <sprite position={[0, -0.025, 0]} scale={[0.52, 0.52, 1]}>
            <spriteMaterial map={glowTex} color="#FFD480" transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
          {i % 2 === 1 && (
            <mesh geometry={flagGeo} position={[0, -0.01, 0]} rotation={[0, wireRotY, 0]}>
              <meshBasicMaterial color={penColors[(i + seed) % penColors.length]} side={THREE.DoubleSide} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}


