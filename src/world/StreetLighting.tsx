import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { getTerrainHeight, ISLAND_RADIUS_X, ISLAND_RADIUS_Z } from './layout';

/**
 * Clean, high-performance street-aligned lighting system (`InstancedMesh` + merged wire geometry):
 *   - Places classic teal-base + cream-shaft + brass-finial poles on BOTH sides of every street:
 *       1. Complete 360° Outer Loop (inner grass side + outer sand side)
 *       2. Central Clock Tower Stone Ring (outer perimeter framing the plaza cleanly)
 *       3. All 4 Cardinal Avenues (South, North, West, East)
 *       4. All 4 Diagonal Connectors (NW, NE, SW, SE)
 *   - Strings continuous dark catenary wires with glowing warm fairy bulbs between consecutive
 *     poles along the SAME side of each street.
 *   - Zero stray poles or floating lights outside the road network!
 */

const POLE_HEIGHT = 4.25;
const WIRE_ATTACH_Y = 4.08;
const WIRE_SAG = 0.52;
const BULBS_PER_SPAN = 5;

function outerLoopPt(angle: number, dTarget = 0.72): [number, number] {
  const wobble =
    0.05 * Math.sin(angle * 2 + 0.5) +
    0.04 * Math.cos(angle * 3 - 0.8) +
    0.025 * Math.sin(angle * 5 + 1.2);
  const scale = dTarget * (1 + wobble);
  return [Math.cos(angle) * ISLAND_RADIUS_X * scale, Math.sin(angle) * ISLAND_RADIUS_Z * scale];
}

interface PoleEntry {
  x: number;
  y: number;
  z: number;
}

interface SpanEntry {
  a: THREE.Vector3;
  b: THREE.Vector3;
}

/** Sample poles + consecutive catenary spans along a single offset curb of a curve */
function sampleRoadSide(
  points: [number, number][],
  offset: number,
  spacing: number,
  closed = false,
  skipPredicate?: (x: number, z: number) => boolean,
): { poles: PoleEntry[]; spans: SpanEntry[] } {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    closed,
    'centripetal',
    0.5,
  );
  const length = curve.getLength();
  const count = Math.max(2, closed ? Math.round(length / spacing) : Math.max(2, Math.round(length / spacing) + 1));

  const rawPoles: (PoleEntry | null)[] = [];
  for (let i = 0; i < count; i++) {
    const t = closed ? i / count : i / (count - 1);
    const pt = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const nx = -tan.z;
    const nz = tan.x;
    const nLen = Math.hypot(nx, nz) || 1;
    const px = pt.x + (nx / nLen) * offset;
    const pz = pt.z + (nz / nLen) * offset;
    if (skipPredicate && skipPredicate(px, pz)) {
      rawPoles.push(null);
      continue;
    }
    rawPoles.push({ x: px, y: getTerrainHeight(px, pz), z: pz });
  }

  const poles: PoleEntry[] = [];
  const spans: SpanEntry[] = [];
  const validIndices: number[] = [];
  rawPoles.forEach((p, idx) => {
    if (p) {
      poles.push(p);
      validIndices.push(idx);
    }
  });

  // Connect consecutive non-skipped poles with catenary wires
  const totalSlots = rawPoles.length;
  for (let i = 0; i < totalSlots; i++) {
    const pA = rawPoles[i];
    const nextIdx = closed ? (i + 1) % totalSlots : i + 1;
    if (nextIdx >= totalSlots) break;
    const pB = rawPoles[nextIdx];
    if (!pA || !pB) continue;
    const dist = Math.hypot(pB.x - pA.x, pB.z - pA.z);
    if (dist < 2.0 || dist > spacing * 1.9) continue;
    spans.push({
      a: new THREE.Vector3(pA.x, pA.y + WIRE_ATTACH_Y, pA.z),
      b: new THREE.Vector3(pB.x, pB.y + WIRE_ATTACH_Y, pB.z),
    });
  }

  return { poles, spans };
}

/** Merge an array of catenary wire tube geometries into one single BufferGeometry */
function mergeWireGeometries(spans: SpanEntry[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const tubularSegs = 10;
  const radialSegs = 4;
  const radius = 0.018;
  let vertOffset = 0;

  for (const s of spans) {
    const mid = new THREE.Vector3(
      (s.a.x + s.b.x) * 0.5,
      (s.a.y + s.b.y) * 0.5 - WIRE_SAG,
      (s.a.z + s.b.z) * 0.5,
    );
    const curve = new THREE.QuadraticBezierCurve3(s.a, mid, s.b);
    const tube = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
    const posAttr = tube.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      positions.push(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
    }
    const idxAttr = tube.index;
    if (idxAttr) {
      for (let i = 0; i < idxAttr.count; i++) {
        indices.push(idxAttr.getX(i) + vertOffset);
      }
    }
    vertOffset += posAttr.count;
    tube.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setIndex(indices);
  merged.computeVertexNormals();
  return merged;
}

export function StreetLighting() {
  const { allPoles, allBulbs, wireGeo } = useMemo(() => {
    const poles: PoleEntry[] = [];
    const spans: SpanEntry[] = [];

    const addBothSides = (
      pts: [number, number][],
      halfOffset: number,
      spacing: number,
      closed = false,
      skip?: (x: number, z: number) => boolean,
    ) => {
      const left = sampleRoadSide(pts, -halfOffset, spacing, closed, skip);
      const right = sampleRoadSide(pts, halfOffset, spacing, closed, skip);
      poles.push(...left.poles, ...right.poles);
      spans.push(...left.spans, ...right.spans);
    };

    // 1. Complete 360° Outer Loop — both inner grass curb & outer sand curb
    const outerPts: [number, number][] = [];
    for (let i = 0; i < 72; i++) {
      outerPts.push(outerLoopPt((i / 72) * Math.PI * 2, 0.72));
    }
    // Skip right where radial avenues intersect the outer loop so no pole stands in an avenue!
    const southOuter = outerLoopPt(Math.PI * 0.5, 0.72);
    const northOuter = outerLoopPt(-Math.PI * 0.5, 0.72);
    const westOuter = outerLoopPt(Math.PI, 0.72);
    const eastOuter = outerLoopPt(0, 0.72);
    const nearJunction = (x: number, z: number) => {
      if (Math.hypot(x, z - 44.97) < 4.5) return true; // Balloon Arch entrance
      if (Math.abs(x) < 3.5 && z > 42) return true; // South Avenue exit
      if (Math.abs(x - 3.68) < 3.2 && z < -45) return true; // North Pier exit
      if (Math.abs(z) < 2.8 && Math.abs(x) > 46) return true; // East/West Avenue exits
      return false;
    };
    addBothSides(outerPts, 2.65, 13.0, true, nearJunction);

    // 2. Center Clock Tower Stone Ring: NO poles or curved wires around the center!
    //    Instead, stretch clean corner-to-corner overhead lighting wires straight across
    //    the 4 avenue corner entrances (Left Corner <-> Right Corner), keeping Big Ben open.
    const addCornerSpan = (ax: number, az: number, bx: number, bz: number, yBoost = 0) => {
      const ay = getTerrainHeight(ax, az) + WIRE_ATTACH_Y + yBoost;
      const by = getTerrainHeight(bx, bz) + WIRE_ATTACH_Y + yBoost;
      spans.push({
        a: new THREE.Vector3(ax, ay, az),
        b: new THREE.Vector3(bx, by, bz),
      });
    };
    // South Grand Avenue corners (facing Big Ben plaza + mid-avenue + near entrance)
    addCornerSpan(-3.15, 19.8, 3.15, 19.8, 0.35);
    addCornerSpan(-3.15, 29.0, 3.15, 29.0, 0.35);
    addCornerSpan(-3.15, 38.2, 3.15, 38.2, 0.35);
    // North, West & East Avenue plaza-entry corner spans
    addCornerSpan(-2.05, -19.8, 3.05, -19.8, 0.25);
    addCornerSpan(-19.8, -2.45, -19.8, 2.45, 0.25);
    addCornerSpan(19.8, -2.45, 19.8, 2.45, 0.25);

    // 3. Four Cardinal Radial Avenues — both left & right sides
    addBothSides([[0, 19.8], [0, southOuter[1] - 2.6]], 3.15, 9.5, false, (x, z) => Math.hypot(x, z - 44.97) < 3.8);
    addBothSides([[0.5, -19.8], [2.4, -34.0], [3.68, northOuter[1] + 2.6]], 2.55, 9.5, false);
    addBothSides([[-19.8, 0], [westOuter[0] + 2.6, westOuter[1]]], 2.45, 9.5, false);
    addBothSides([[19.8, 0], [eastOuter[0] - 2.6, eastOuter[1]]], 2.45, 9.5, false);

    // 4. Four Diagonal Connectors — both left & right sides
    const diagAngles = [-Math.PI * 0.75, -Math.PI * 0.25, Math.PI * 0.75, Math.PI * 0.25];
    diagAngles.forEach((a) => {
      const inner: [number, number] = [Math.cos(a) * 20.5, Math.sin(a) * 20.5];
      const outerRaw = outerLoopPt(a, 0.72);
      const outer: [number, number] = [outerRaw[0] - Math.cos(a) * 3.4, outerRaw[1] - Math.sin(a) * 3.4];
      addBothSides([inner, outer], 2.25, 10.5, false);
    });

    // Compute glowing fairy bulb positions along every catenary wire
    const bulbs: THREE.Vector3[] = [];
    for (const s of spans) {
      const mid = new THREE.Vector3(
        (s.a.x + s.b.x) * 0.5,
        (s.a.y + s.b.y) * 0.5 - WIRE_SAG,
        (s.a.z + s.b.z) * 0.5,
      );
      const curve = new THREE.QuadraticBezierCurve3(s.a, mid, s.b);
      for (let i = 1; i <= BULBS_PER_SPAN; i++) {
        bulbs.push(curve.getPoint(i / (BULBS_PER_SPAN + 1)));
      }
    }

    return {
      allPoles: poles,
      allBulbs: bulbs,
      wireGeo: mergeWireGeometries(spans),
    };
  }, []);

  const baseRef = useRef<THREE.InstancedMesh>(null);
  const shaftRef = useRef<THREE.InstancedMesh>(null);
  const finialRef = useRef<THREE.InstancedMesh>(null);
  const topBulbRef = useRef<THREE.InstancedMesh>(null);
  const wireBulbRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    allPoles.forEach((p, i) => {
      // Teal plinth base
      dummy.position.set(p.x, p.y + 0.14, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      baseRef.current?.setMatrixAt(i, dummy.matrix);

      // Cream pole shaft
      dummy.position.set(p.x, p.y + 0.28 + (POLE_HEIGHT - 0.28) * 0.5, p.z);
      dummy.updateMatrix();
      shaftRef.current?.setMatrixAt(i, dummy.matrix);

      // Brass finial cap
      dummy.position.set(p.x, p.y + POLE_HEIGHT + 0.08, p.z);
      dummy.updateMatrix();
      finialRef.current?.setMatrixAt(i, dummy.matrix);

      // Warm glowing globe lantern right below finial
      dummy.position.set(p.x, p.y + WIRE_ATTACH_Y + 0.04, p.z);
      dummy.updateMatrix();
      topBulbRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (baseRef.current) baseRef.current.instanceMatrix.needsUpdate = true;
    if (shaftRef.current) shaftRef.current.instanceMatrix.needsUpdate = true;
    if (finialRef.current) finialRef.current.instanceMatrix.needsUpdate = true;
    if (topBulbRef.current) topBulbRef.current.instanceMatrix.needsUpdate = true;

    allBulbs.forEach((b, i) => {
      dummy.position.set(b.x, b.y - 0.04, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      wireBulbRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (wireBulbRef.current) wireBulbRef.current.instanceMatrix.needsUpdate = true;
  }, [allPoles, allBulbs]);

  return (
    <group name="midnight_island_street_lighting">
      {/* Pole Bases */}
      <instancedMesh ref={baseRef} args={[undefined, undefined, allPoles.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.26, 0.28, 10]} />
        <meshStandardMaterial color="#185C63" roughness={0.68} />
      </instancedMesh>

      {/* Pole Shafts */}
      <instancedMesh ref={shaftRef} args={[undefined, undefined, allPoles.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.068, 0.095, POLE_HEIGHT - 0.28, 8]} />
        <meshStandardMaterial color="#D6D1C6" roughness={0.62} />
      </instancedMesh>

      {/* Brass Finials */}
      <instancedMesh ref={finialRef} args={[undefined, undefined, allPoles.length]}>
        <sphereGeometry args={[0.11, 8, 8]} />
        <meshStandardMaterial color="#C89B3B" metalness={0.55} roughness={0.3} />
      </instancedMesh>

      {/* Warm Glowing Pole-Top Lanterns */}
      <instancedMesh ref={topBulbRef} args={[undefined, undefined, allPoles.length]}>
        <sphereGeometry args={[0.145, 10, 8]} />
        <meshBasicMaterial color={[2.0, 1.65, 1.05]} toneMapped={false} />
      </instancedMesh>

      {/* Merged Catenary Lighting Wires */}
      <mesh name="street_catenary_wires" geometry={wireGeo}>
        <meshBasicMaterial color="#1E2336" />
      </mesh>

      {/* Warm Fairy Bulbs Along Every Wire */}
      <instancedMesh ref={wireBulbRef} args={[undefined, undefined, allBulbs.length]}>
        <sphereGeometry args={[0.062, 7, 6]} />
        <meshBasicMaterial color={[2.1, 1.78, 1.18]} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
