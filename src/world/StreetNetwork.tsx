import { useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import {
  getTerrainHeight,
  ISLAND_RADIUS_X,
  ISLAND_RADIUS_Z,
} from './layout';
import { StreetLighting } from './StreetLighting';

/**
 * Clean, Symmetrical, Solid Stone Road Network for Midnight Island 3D
 *
 * Uses CLONED textures (`repeat: (1,1)`, `wrapS: ClampToEdgeWrapping`) so every single
 * road renders as ONE solid broad stone walkway (zero parallel thin strips!).
 *
 * Layout:
 *   1. Central Clock Tower Circular Stone Ring (`r = 16.5 m`, `4.6 m` wide) — heart of the island!
 *   2. Complete 360° Outer Grass-to-Sand Loop (`d = 0.72` matching `islandEdgeFactor`, `4.4 m` wide).
 *   3. 4 Cardinal Radial Avenues connecting Outer Loop <-> Clock Tower Ring:
 *        - South Grand Avenue through Balloon Arch Entrance (`5.4 m` wide)
 *        - North Avenue to Sunrise Pier (`4.2 m` wide)
 *        - West Promenade (`4.0 m` wide)
 *        - East Promenade (`4.0 m` wide)
 *   4. 4 Diagonal Scenic Connectors linking NW / NE / SW / SE inner attraction districts cleanly.
 */

function outerLoopPoint(angle: number, dTarget = 0.72): [number, number] {
  const wobble =
    0.05 * Math.sin(angle * 2 + 0.5) +
    0.04 * Math.cos(angle * 3 - 0.8) +
    0.025 * Math.sin(angle * 5 + 1.2);
  const scale = dTarget * (1 + wobble);
  return [Math.cos(angle) * ISLAND_RADIUS_X * scale, Math.sin(angle) * ISLAND_RADIUS_Z * scale];
}

function makeCirclePts(r: number, steps = 48): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}

function buildSolidRoadGeo(
  points: [number, number][],
  width: number,
  layer: number,
  closed = false,
): THREE.BufferGeometry {
  const curvePts = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(curvePts, closed, 'centripetal', 0.5);
  const length = curve.getLength();
  const segs = Math.max(24, Math.round(length * (closed ? 1.2 : 1.4)));
  const cols = 4;
  const halfW = width * 0.5;
  const tileLen = width * 2.2;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const yLift = 0.042 + layer * 0.006;

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const nx = -tan.z;
    const nz = tan.x;
    const nLen = Math.hypot(nx, nz) || 1;
    const rx = nx / nLen;
    const rz = nz / nLen;
    const vCoord = (t * length) / tileLen;

    for (let c = 0; c <= cols; c++) {
      const f = c / cols;
      const off = (f - 0.5) * 2 * halfW;
      const wx = pt.x + rx * off;
      const wz = pt.z + rz * off;
      const crown = Math.sin(f * Math.PI) * 0.014;
      const wy = getTerrainHeight(wx, wz) + yLift + crown;
      positions.push(wx, wy, wz);
      // Exact 0..1 across width so ONE solid cobblestone band spans the full road!
      uvs.push(f, vCoord);
    }
  }

  const stride = cols + 1;
  for (let i = 0; i < segs; i++) {
    for (let c = 0; c < cols; c++) {
      const a = i * stride + c;
      const b = a + 1;
      const d = (i + 1) * stride + c;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('uv2', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Build a seamless terrain-conforming circular stone disc filling the entire Clock Tower Plaza */
function buildPlazaFillGeo(radius = 16.2, rings = 18, sectors = 72): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const yLift = 0.044;
  const tileSize = 5.4;

  // Center vertex
  positions.push(0, getTerrainHeight(0, 0) + yLift, 0);
  uvs.push(0, 0);

  for (let ri = 1; ri <= rings; ri++) {
    const r = (ri / rings) * radius;
    for (let si = 0; si <= sectors; si++) {
      const a = (si / sectors) * Math.PI * 2;
      const wx = Math.cos(a) * r;
      const wz = Math.sin(a) * r;
      const wy = getTerrainHeight(wx, wz) + yLift;
      positions.push(wx, wy, wz);
      uvs.push(wx / tileSize, wz / tileSize);
    }
  }

  const stride = sectors + 1;
  // Center fan
  for (let si = 0; si < sectors; si++) {
    indices.push(0, 1 + si + 1, 1 + si);
  }
  // Concentric rings
  for (let ri = 1; ri < rings; ri++) {
    const r0 = 1 + (ri - 1) * stride;
    const r1 = 1 + ri * stride;
    for (let si = 0; si < sectors; si++) {
      const a = r0 + si;
      const b = a + 1;
      const d = r1 + si;
      const e = d + 1;
      indices.push(a, b, d, b, e, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('uv2', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Crop out the transparent side curbs of the road texture so the plaza fill is 100% solid opaque stone */
function makeOpaqueCobbleTile(src: THREE.Texture, isColor = false): THREE.Texture {
  const img = src.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap | undefined;
  if (!img || !('width' in img) || !img.width || !img.height) {
    const fallback = src.clone();
    fallback.wrapS = THREE.RepeatWrapping;
    fallback.wrapT = THREE.RepeatWrapping;
    if (isColor) fallback.colorSpace = THREE.SRGBColorSpace;
    fallback.needsUpdate = true;
    return fallback;
  }
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cropX = img.width * 0.16;
    const cropW = img.width * 0.68;
    ctx.drawImage(img as CanvasImageSource, cropX, 0, cropW, img.height, 0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  tex.anisotropy = 4;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function StreetNetwork() {
  const [rawAlbedo, rawNormal, rawRough, rawAO] = useTexture([
    '/textures/streets/mossy_cobblestone/mossy_cobble_albedo.png',
    '/textures/streets/mossy_cobblestone/mossy_cobble_normal_gl.png',
    '/textures/streets/mossy_cobblestone/mossy_cobble_roughness.png',
    '/textures/streets/mossy_cobblestone/mossy_cobble_ao.png',
  ]);

  // Isolated cloned textures — guaranteed repeat (1, 1) across width!
  const { albedo, normalGL, roughness, ao } = useMemo(() => {
    const c = (src: THREE.Texture, isColor = false) => {
      const t = src.clone();
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1, 1);
      t.anisotropy = 4;
      if (isColor) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    };
    return {
      albedo: c(rawAlbedo, true),
      normalGL: c(rawNormal),
      roughness: c(rawRough),
      ao: c(rawAO),
    };
  }, [rawAlbedo, rawNormal, rawRough, rawAO]);

  // Opaque seamless stone textures for the Clock Tower circular plaza interior
  const plazaMaps = useMemo(
    () => ({
      albedo: makeOpaqueCobbleTile(rawAlbedo, true),
      normalGL: makeOpaqueCobbleTile(rawNormal),
      roughness: makeOpaqueCobbleTile(rawRough),
      ao: makeOpaqueCobbleTile(rawAO),
    }),
    [rawAlbedo, rawNormal, rawRough, rawAO],
  );

  const roadMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: albedo,
        normalMap: normalGL,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughnessMap: roughness,
        roughness: 1.0,
        aoMap: ao,
        aoMapIntensity: 0.62,
        metalness: 0.0,
        alphaTest: 0.3,
        transparent: false,
        depthWrite: true,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
        envMapIntensity: 0.45,
      }),
    [albedo, normalGL, roughness, ao],
  );

  const plazaMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: plazaMaps.albedo,
        normalMap: plazaMaps.normalGL,
        normalScale: new THREE.Vector2(0.68, 0.68),
        roughnessMap: plazaMaps.roughness,
        roughness: 1.0,
        aoMap: plazaMaps.ao,
        aoMapIntensity: 0.58,
        metalness: 0.0,
        transparent: false,
        depthWrite: true,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
        envMapIntensity: 0.45,
      }),
    [plazaMaps],
  );

  const plazaFillGeo = useMemo(() => buildPlazaFillGeo(16.2, 18, 72), []);

  const roads = useMemo(() => {
    const out: { id: string; geo: THREE.BufferGeometry }[] = [];

    // 1. Complete 360° Outer Walking Loop separating sand & grass
    const outerPts: [number, number][] = [];
    for (let i = 0; i < 72; i++) {
      outerPts.push(outerLoopPoint((i / 72) * Math.PI * 2, 0.72));
    }
    out.push({ id: 'outer_loop_360', geo: buildSolidRoadGeo(outerPts, 4.4, 0, true) });

    // 2. Central Clock Tower Circular Stone Ring (center of the island!)
    out.push({ id: 'clock_tower_ring', geo: buildSolidRoadGeo(makeCirclePts(16.5, 48), 4.6, 1, true) });

    // 3. Four Cardinal Radial Avenues (Outer Loop <-> Clock Tower Ring)
    const southOuter = outerLoopPoint(Math.PI * 0.5, 0.72);
    out.push({ id: 'ave_south', geo: buildSolidRoadGeo([[0, 16.5], [0, southOuter[1] + 5.5]], 5.4, 2) });

    const northOuter = outerLoopPoint(-Math.PI * 0.5, 0.72);
    out.push({ id: 'ave_north', geo: buildSolidRoadGeo([[0, -16.5], [2.4, -34.0], [3.68, northOuter[1]]], 4.2, 2) });

    const westOuter = outerLoopPoint(Math.PI, 0.72);
    out.push({ id: 'ave_west', geo: buildSolidRoadGeo([[-16.5, 0], westOuter], 4.0, 2) });

    const eastOuter = outerLoopPoint(0, 0.72);
    out.push({ id: 'ave_east', geo: buildSolidRoadGeo([[16.5, 0], eastOuter], 4.0, 2) });

    // 4. Four Diagonal Scenic Connectors (NW, NE, SW, SE districts -> Clock Tower Ring)
    const diagAngles = [-Math.PI * 0.75, -Math.PI * 0.25, Math.PI * 0.75, Math.PI * 0.25];
    diagAngles.forEach((a, idx) => {
      const inner: [number, number] = [Math.cos(a) * 16.5, Math.sin(a) * 16.5];
      const outer = outerLoopPoint(a, 0.72);
      out.push({ id: `diag_${idx}`, geo: buildSolidRoadGeo([inner, outer], 3.6, 1) });
    });

    // 5. Seamless Flush Stone Bridge Approach Connectors (extending UNDER each bridge's twin stone plinths — ZERO gaps!)
    //    North Sunrise Pier
    out.push({
      id: 'conn_north_pier',
      geo: buildSolidRoadGeo([[3.68, northOuter[1] + 2.8], [3.68, -51.5], [3.68, -57.2]], 4.0, 2),
    });
    //    West Lookout Bridge (exact localX = +8.9 gateway at -62.55, 30.48 -> overlapping under deck to -64.0, 30.8!)
    const westBridgeOuter = outerLoopPoint(Math.atan2(25.5, -52.5), 0.72);
    out.push({
      id: 'conn_west_bridge',
      geo: buildSolidRoadGeo([westBridgeOuter, [-56.8, 28.0], [-62.55, 30.48], [-64.2, 30.85]], 3.3, 2),
    });
    //    SW Rowboat Dock Bridge (exact localZ = -6.3 gateway at -37.62, 49.17 -> overlapping under deck to -38.1, 50.6!)
    const boatBridgeOuter = outerLoopPoint(Math.atan2(42.0, -34.0), 0.72);
    out.push({
      id: 'conn_boat_bridge',
      geo: buildSolidRoadGeo([boatBridgeOuter, [-36.0, 45.2], [-37.62, 49.17], [-38.15, 50.8]], 3.3, 2),
    });

    return out;
  }, []);

  return (
    <group name="midnight_island_solid_road_network">
      {/* Seamless opaque cobblestone plaza filling the entire interior of the Clock Tower ring */}
      <mesh name="clock_tower_plaza_fill" geometry={plazaFillGeo} material={plazaMat} receiveShadow />
      {roads.map((r) => (
        <mesh key={r.id} geometry={r.geo} material={roadMat} receiveShadow />
      ))}
      {/* Street-aligned lighting poles & catenary fairy wires along BOTH sides of every street */}
      <StreetLighting />
    </group>
  );
}
