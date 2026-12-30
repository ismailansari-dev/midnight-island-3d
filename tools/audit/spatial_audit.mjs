import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

// Transpile & load src/world/layout.ts directly so audit checks the REAL live coordinates!
const root = path.resolve(process.cwd());
const layoutPath = path.join(root, 'src', 'world', 'layout.ts');
const src = fs.readFileSync(layoutPath, 'utf8');
const transpiled = ts.transpileModule(src, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;

const mod = { exports: {} };
const fn = new Function('exports', 'require', 'module', transpiled);
fn(mod.exports, () => ({}), mod);
const L = mod.exports;

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const issues = [];
const warnings = [];

console.log('=== MIDNIGHT ISLAND 3D — ITERATION 13 SPATIAL AUDIT ===');
const area = Math.PI * L.ISLAND_RADIUS_X * L.ISLAND_RADIUS_Z;
console.log(`Island Radii: RX=${L.ISLAND_RADIUS_X}m, RZ=${L.ISLAND_RADIUS_Z}m | Area=${area.toFixed(1)} m² (vs 1916.4 m² baseline = ${(area / 1916.4).toFixed(2)}×)`);

// 1. Check solid collider pairwise overlaps
for (let i = 0; i < L.WORLD_COLLIDERS.length; i++) {
  for (let j = i + 1; j < L.WORLD_COLLIDERS.length; j++) {
    const a = L.WORLD_COLLIDERS[i];
    const b = L.WORLD_COLLIDERS[j];
    const gap = dist(a, b) - (a.r + b.r);
    if (gap < 0) issues.push(`COLLIDER OVERLAP #${i} (${a.x},${a.z}) <-> #${j} (${b.x},${b.z}): gap=${gap.toFixed(2)}m`);
    else if (gap < 1.5) warnings.push(`TIGHT COLLIDER GAP #${i} <-> #${j}: gap=${gap.toFixed(2)}m`);
  }
}

// 2. Check player spawn validity
const spawn = { x: -0.48, z: 29.2 };
if (!L.isOnWalkableIsland(spawn.x, spawn.z)) {
  issues.push(`SPAWN OFF ISLAND: (${spawn.x}, ${spawn.z})`);
}
for (let i = 0; i < L.WORLD_COLLIDERS.length; i++) {
  const c = L.WORLD_COLLIDERS[i];
  const gap = dist(spawn, c) - (c.r + 0.45);
  if (gap < 0) issues.push(`SPAWN INSIDE COLLIDER #${i}: gap=${gap.toFixed(2)}m`);
}

// 3. Check cottages inside walkable island & clear of palms
for (const cot of L.COTTAGES) {
  if (!L.isOnWalkableIsland(cot.x, cot.z)) {
    issues.push(`COTTAGE OFF ISLAND: ${cot.id} (${cot.x}, ${cot.z})`);
  }
}
for (let pi = 0; pi < L.PALM_POSITIONS.length; pi++) {
  const p = L.PALM_POSITIONS[pi];
  if (L.islandEdgeFactor(p.x, p.z) > 1.02) {
    warnings.push(`PALM #${pi} PAST SHORELINE: (${p.x},${p.z}) edge=${L.islandEdgeFactor(p.x, p.z).toFixed(2)}`);
  }
  if (Math.abs(p.x) < 4.5 && p.z > 9.5 && p.z < 31.5) {
    issues.push(`PALM #${pi} BLOCKING SOUTH AVENUE: (${p.x},${p.z})`);
  }
  for (let ci = 0; ci < L.WORLD_COLLIDERS.length; ci++) {
    const c = L.WORLD_COLLIDERS[ci];
    const d = dist(p, c);
    if (d < c.r + 1.0) {
      issues.push(`PALM #${pi} (${p.x},${p.z}) TOO CLOSE TO COLLIDER #${ci} (${c.x},${c.z}): d=${d.toFixed(2)}m`);
    }
  }
}

// 4. Check Polaroids clear of colliders & palms
for (const m of L.POLAROID_MEMORIES) {
  if (!L.isOnWalkableIsland(m.x, m.z)) {
    issues.push(`POLAROID OFF ISLAND: ${m.id} (${m.x},${m.z})`);
  }
  for (let ci = 0; ci < L.WORLD_COLLIDERS.length; ci++) {
    const c = L.WORLD_COLLIDERS[ci];
    const d = dist(m, c);
    if (d < c.r + 1.2) {
      issues.push(`POLAROID ${m.id} TOO CLOSE TO COLLIDER #${ci}: d=${d.toFixed(2)}m`);
    }
  }
  for (let pi = 0; pi < L.PALM_POSITIONS.length; pi++) {
    const p = L.PALM_POSITIONS[pi];
    const d = dist(m, p);
    if (d < 2.2) {
      warnings.push(`POLAROID ${m.id} CLOSE TO PALM #${pi}: d=${d.toFixed(2)}m`);
    }
  }
}

// 5. Check interactables inside walkable area
for (const it of L.INTERACTABLES) {
  if (!L.isOnWalkableIsland(it.x, it.z)) {
    issues.push(`INTERACTABLE OFF WALKABLE ISLAND: ${it.id} (${it.x},${it.z})`);
  }
}

// 6. Check district center distances
const districtKeys = ['clockTower', 'balloonArch', 'danceFloor', 'quizStage', 'hotAirBalloon', 'chaiStall', 'photoBooth', 'pier', 'campfire', 'skyWriteEasel', 'lanternTable', 'wishBalloons', 'fireworkRack'];
let minDistrictDist = Infinity;
let minPair = '';
for (let i = 0; i < districtKeys.length; i++) {
  for (let j = i + 1; j < districtKeys.length; j++) {
    const a = L.WORLD_LANDMARKS[districtKeys[i]];
    const b = L.WORLD_LANDMARKS[districtKeys[j]];
    const d = dist(a, b);
    if (d < minDistrictDist) {
      minDistrictDist = d;
      minPair = `${districtKeys[i]} <-> ${districtKeys[j]}`;
    }
  }
}
console.log(`Closest landmark pair: ${minPair} = ${minDistrictDist.toFixed(2)} m`);
console.log(`Colliders=${L.WORLD_COLLIDERS.length}, Cottages=${L.COTTAGES.length}, Palms=${L.PALM_POSITIONS.length}, Polaroids=${L.POLAROID_MEMORIES.length}, Interactables=${L.INTERACTABLES.length}, Paths=${L.PATH_SEGMENTS.length}`);
console.log(`ISSUES=${issues.length} | WARNINGS=${warnings.length}`);
for (const w of warnings) console.log('  [WARN]', w);
for (const e of issues) console.log('  [FAIL]', e);
if (issues.length > 0) process.exit(1);
console.log('SPATIAL_AUDIT=PASS');
