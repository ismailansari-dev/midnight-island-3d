import { useMemo } from 'react';
import { getTerrainHeight, islandEdgeFactor } from './layout';
import { PalmTreePack } from './PalmTreePack';
import { GoldmoundSpiraea } from './GoldmoundSpiraea';
import { JapaneseLanterns } from './JapaneseLanterns';

/**
 * Iteration 27 Vegetation:
 *  - Preserves ALL 34 upright grounded GLTF palm trees (`<PalmTreePack />`).
 *  - Preserves ALL 32 Goldmound Spiraea red-flowering bushes (`<GoldmoundSpiraea />`).
 *  - Replaced all 48 old slate-blue dodecahedron coastal rocks with instanced
 *    traditional Stone Japanese Lanterns (`<JapaneseLanterns />`, CC-BY-4.0 by magiccc).
 *  - Preserves clean lightweight grass tufts away from Big Ben Plaza & streets.
 */
export function Vegetation() {

  const grassTufts = useMemo(() => {
    const arr: { x: number; z: number; ry: number; s: number }[] = [];
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 240; i++) {
      const x = (rand() - 0.5) * 112;
      const z = (rand() - 0.5) * 104;
      const d = islandEdgeFactor(x, z);
      if (d > 0.66) continue;
      // Exclude the entire paved Clock Tower Stone Plaza + Ring (r < 19.2 m)
      if (Math.sqrt(x * x + z * z) < 19.2) continue;
      // Exclude cardinal avenues so zero grass tufts poke through stone roads
      if (Math.abs(x) < 3.6 && z > 15 && z < 56) continue;
      if (Math.abs(x - 1.8) < 3.2 && z < -15 && z > -52) continue;
      if (Math.abs(z) < 2.8 && Math.abs(x) > 15 && Math.abs(x) < 58) continue;
      arr.push({ x, z, ry: rand() * Math.PI, s: 0.58 + rand() * 0.55 });
    }
    return arr;
  }, []);

  return (
    <group>
      {/* Preserved Upright Grounded Palm Trees (34 instances, 1.0× scale) */}
      <PalmTreePack />

      {/* Preserved Goldmound Spiraea Red Flowering Shrubs (32 instances, 1.0× scale) */}
      <GoldmoundSpiraea />

      {/* Restored Lightweight Grass Tufts */}
      {grassTufts.map((g, i) => {
        const y = getTerrainHeight(g.x, g.z);
        return (
          <group key={i} position={[g.x, y, g.z]} rotation={[0, g.ry, 0]} scale={g.s}>
            {[-0.1, 0, 0.1].map((ox, bi) => (
              <mesh key={bi} position={[ox, 0.19, 0]} rotation={[0, 0, (bi - 1) * 0.28]}>
                <coneGeometry args={[0.048, 0.44, 4]} />
                <meshStandardMaterial color={bi === 1 ? '#3A633C' : '#2C4E32'} roughness={0.9} flatShading />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Traditional Stone Japanese Lanterns (replaced all 48 old slate-blue dodecahedron rocks!) */}
      <JapaneseLanterns />
    </group>
  );
}
