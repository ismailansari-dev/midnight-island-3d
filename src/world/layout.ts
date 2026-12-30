import type { ColliderCircle, InteractableDef, PolaroidMemory, StarMemory } from '../types';

/**
 * Shared island coordinates & analytic terrain height function (Iteration 17 — 1.71× Expanded Footprint).
 *
 * Baseline Iter 13–16: ISLAND_RADIUS_X = 39.0 m, ISLAND_RADIUS_Z = 37.5 m (~4,595 m²)
 * Expanded Iter 17:    ISLAND_RADIUS_X = 51.0 m, ISLAND_RADIUS_Z = 49.0 m (~7,851 m² = 1.71× / 4.10× vs Iter 12!)
 *
 * Every character, building, cottage, Big Ben, tree, bush, bench, and lamp retains 1.0× scale.
 * Only the island footprint, district spacing, connecting paths, ocean, and horizon expand!
 */

export const ISLAND_RADIUS_X = 72.1;
export const ISLAND_RADIUS_Z = 69.3;

/** Returns smooth organic radius multiplier by angle. */
export function islandEdgeFactor(x: number, z: number): number {
  const angle = Math.atan2(z, x);
  const wobble =
    0.05 * Math.sin(angle * 2 + 0.5) +
    0.04 * Math.cos(angle * 3 - 0.8) +
    0.025 * Math.sin(angle * 5 + 1.2);
  const nx = x / ISLAND_RADIUS_X;
  const nz = z / ISLAND_RADIUS_Z;
  return Math.sqrt(nx * nx + nz * nz) / (1 + wobble);
}

/** Exact analytic ground height matching terrain vertex displacement. */
export function getTerrainHeight(x: number, z: number): number {
  const d = islandEdgeFactor(x, z);
  const gentleRoll = 0.11 * Math.sin(x * 0.07) * Math.cos(z * 0.07) + 0.05 * Math.sin(x * 0.13 - z * 0.10);
  if (d < 0.72) {
    const t = Math.max(0, Math.min(1, (0.72 - d) / 0.18));
    return 0.12 + t * 0.24 + gentleRoll * t;
  }
  if (d < 1.0) {
    const t = (d - 0.72) / 0.28;
    const smooth = t * t * (3 - 2 * t);
    return 0.12 * (1 - smooth) - 0.55 * smooth;
  }
  const extra = Math.min(1, (d - 1.0) / 0.45);
  return -0.55 - extra * 2.4;
}

/** Is position on walkable dry island sand/grass or wooden piers? Hard collisions keep players inside ALL bridge railings and out of the ocean! */
export function isOnWalkableIsland(x: number, z: number): boolean {
  // 1. North Sunrise Pier boardwalk (exact plank width inside rope railings) + octagonal bench deck + wide sand approach
  if (x >= 1.9 && x <= 5.45 && z <= -40.0 && z >= -84.0) return true;
  if (Math.hypot(x - 3.68, z + 84.85) <= 3.1) return true;
  // 2. SW Rowboat Dock Bridge — exact rotated local frame (center -39.6, 55.15, rotY = -0.32)
  {
    const dx = x + 39.6;
    const dz = z - 55.15;
    const c = Math.cos(0.32);
    const s = Math.sin(0.32);
    const lx = dx * c + dz * s;
    const lz = -dx * s + dz * c;
    // Wide sand approach at entry (lz < -6.0), clamped strictly inside rope railings on bridge (|lx| <= 1.18)
    if (lz >= -11.0 && lz <= -5.5 && Math.abs(lx) <= 4.5) return true;
    if (lz >= -6.3 && lz <= 6.2 && Math.abs(lx) <= 1.18) return true;
    // Wide boat boarding platform at ocean end
    if (lz > 6.2 && lz <= 8.0 && Math.abs(lx) <= 2.0) return true;
  }
  // 3. West Wooden Boardwalk Lookout Bridge — exact rotated local frame (center -71.2, 32.6, rotY = 0.24)
  {
    const dx = x + 71.2;
    const dz = z - 32.6;
    const c = Math.cos(-0.24);
    const s = Math.sin(-0.24);
    const lx = dx * c + dz * s;
    const lz = -dx * s + dz * c;
    // Wide sand approach at entry (lx > 8.5), clamped strictly inside rope railings on bridge (|lz| <= 1.18)
    if (lx >= 8.2 && lx <= 16.0 && Math.abs(lz) <= 4.5) return true;
    if (lx >= -7.8 && lx <= 8.9 && Math.abs(lz) <= 1.18) return true;
    // Octagonal lookout deck at ocean tip
    if (Math.hypot(lx + 8.6, lz) <= 2.85) return true;
  }
  // Hard dry-shoreline barrier (0.86) — prevents entering ocean water everywhere else!
  return islandEdgeFactor(x, z) < 0.86;
}

export const WORLD_LANDMARKS = {
  // District A — Central Plaza (Big Ben hero centerpiece!)
  clockTower: { x: 0, z: 0 },
  balloonArch: { x: 0, z: 44.97 },
  danceRingBlue: { x: -4.53, z: 11.6 },
  danceRingPink: { x: 4.53, z: 11.6 },

  // STRICT 1-EVENT-PER-SECTOR LAYOUT (Each of the 8 wedges = 1 Event + 1 House + 4 Corner Photo Stands!)
  // S0 (E-SE): Farewell Fire
  campfire: { x: 35.6, z: 14.2, },
  // S1 (S-SE): Make a Wish Balloons
  wishBalloons: { x: 14.8, z: 29.8 },
  // S2 (S-SW): Chinese Fireworks Shop
  fireworkRack: { x: -13.2, z: 30.8 },
  // S3 (W-SW): PodMic Dancing Stage
  danceFloor: { x: -33.2, z: 11.4, rotY: 1.90, size: 10.6, audienceX: -31.74, audienceZ: 10.87 },
  // S4 (W-NW): Hot Air Balloon
  hotAirBalloon: { x: -34.2, z: -13.2, r: 2.9 },
  // S5 (N-NW): ArchCraft Pavilion
  quizStage: { x: -14.8, z: -30.5, r: 3.1 },
  // S6 (N-NE): Coffee Shop
  chaiStall: { x: 13.8, z: -29.8 },
  // S7 (E-NE): Valentine Photo Studio
  photoBooth: { x: 31.8, z: -12.6 },

  // Dedicated foreground plaza spots (symmetrical left & right of Big Ben — 100% open & instantly visible!)
  lanternTable: { x: -9.4, z: 7.8 },    // Left foreground of Big Ben Stone Plaza
  skyWriteEasel: { x: 9.4, z: 7.8 },    // Right foreground of Big Ben Stone Plaza

  // Waterfront docks
  pier: { x: 3.68, z: -66.47, width: 3.8, length: 24.0 },
  rowboatDock: { x: -39.6, z: 55.15 },
} as const;

/** 10 Residential Tiny Houses: exactly 1 per sector (S0..S7) + 2 outer coastal cottages on the beach crescent */
export const COTTAGES = [
  // S0 (E-SE)
  { id: 'cottage_se', x: 35.8, z: 24.8, rotY: -2.178, scale: 0.98, wallColor: '#B9A3A9', roofColor: '#7B3452', roofStripe: '#9B486A' },
  // S1 (S-SE)
  { id: 'house_s_garden', x: 10.4, z: 38.2, rotY: -2.876, scale: 0.97, wallColor: '#B9A3A9', roofColor: '#7B3452', roofStripe: '#9B486A' },
  // S2 (S-SW)
  { id: 'house_w_garden', x: -24.2, z: 32.8, rotY: 2.506, scale: 0.96, wallColor: '#B5AEA5', roofColor: '#1E4652', roofStripe: '#285A68' },
  // S3 (W-SW)
  { id: 'cottage_nw', x: -35.8, z: 22.8, rotY: 2.138, scale: 1.04, wallColor: '#B5AEA5', roofColor: '#1E4652', roofStripe: '#285A68' },
  // S4 (W-NW)
  { id: 'house_nw_coast', x: -36.8, z: -24.2, rotY: 0.989, scale: 1.00, wallColor: '#98A6B8', roofColor: '#7A3548', roofStripe: '#99485D' },
  // S5 (N-NW)
  { id: 'cottage_nnw', x: -26.2, z: -35.8, rotY: 0.632, scale: 1.00, wallColor: '#98A6B8', roofColor: '#7A3548', roofStripe: '#99485D' },
  // S6 (N-NE)
  { id: 'cottage_nne', x: 22.8, z: -34.2, rotY: -0.588, scale: 1.02, wallColor: '#C29FA7', roofColor: '#1E4855', roofStripe: '#2D606F' },
  // S7 (E-NE)
  { id: 'cottage_e', x: 35.8, z: -22.2, rotY: -1.016, scale: 1.05, wallColor: '#8B89A8', roofColor: '#253D62', roofStripe: '#355382' },
  // 2 Outer Coastal Crescent Cottages (cleanly outside outer loop on scenic beach meadow, facing inward)
  { id: 'house_n_village', x: -16.8, z: -53.8, rotY: 0.302, scale: 0.95, wallColor: '#C29FA7', roofColor: '#1E4855', roofStripe: '#2D606F' },
  { id: 'house_ne_coast', x: 48.8, z: -25.2, rotY: -1.088, scale: 1.04, wallColor: '#8B89A8', roofColor: '#253D62', roofStripe: '#355382' },
] as const;

/** 16 calculated scenic benches: 8 roadside benches (facing avenues) + 8 beachfront lookout benches (facing the moonlit ocean) */
export const SCENIC_BENCHES: { x: number; z: number; rotY: number }[] = [
  // 8 Roadside Benches (Left & Right along South, North, West & East Avenues)
  { x: -4.2, z: 24.5, rotY: Math.PI * 0.5 },
  { x: 4.2, z: 24.5, rotY: -Math.PI * 0.5 },
  { x: -4.2, z: 36.2, rotY: Math.PI * 0.5 },
  { x: 4.2, z: 36.2, rotY: -Math.PI * 0.5 },
  { x: -3.4, z: -29.0, rotY: Math.PI * 0.5 },
  { x: 6.2, z: -29.0, rotY: -Math.PI * 0.5 },
  { x: -29.0, z: 3.4, rotY: Math.PI },
  { x: 29.0, z: -3.4, rotY: 0 },
  // 8 Beachfront Lookout Benches evenly spaced at 45° around the outer sand (facing the sea!)
  ...Array.from({ length: 8 }, (_, i) => {
    const deg = i * 45 + 22.5;
    const rad = (deg * Math.PI) / 180;
    const wobble =
      0.05 * Math.sin(rad * 2 + 0.5) +
      0.04 * Math.cos(rad * 3 - 0.8) +
      0.025 * Math.sin(rad * 5 + 1.2);
    const s = 0.84 * (1 + wobble);
    const x = Math.cos(rad) * ISLAND_RADIUS_X * s;
    const z = Math.sin(rad) * ISLAND_RADIUS_Z * s;
    // Face outward toward the sapphire ocean & moonlit horizon
    return {
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      rotY: Number(Math.atan2(x, z).toFixed(3)),
    };
  }),
];

const MEMORY_SEED_THEMES: { title: string; caption: string; dateLabel: string; theme: PolaroidMemory['theme'] }[] = [
  { title: 'Roses & Quiet Smiles', caption: 'The evening we stopped checking the clock.', dateLabel: 'Spring Memory', theme: 'roses' },
  { title: 'Flowers in Your Hand', caption: 'You hid behind your hair and handed me a blossom.', dateLabel: 'Summer Memory', theme: 'stars' },
  { title: 'Two Glasses of Chai', caption: 'Rain outside, warm hands, and a hundred stories.', dateLabel: 'Monsoon Memory', theme: 'chai' },
  { title: 'The Sunrise Pier', caption: 'Waves glowing silver while we promised one more walk.', dateLabel: 'Autumn Memory', theme: 'pier' },
  { title: 'Lanterns Over Sea', caption: 'Every wish floated higher than we expected.', dateLabel: 'Festival Night', theme: 'lanterns' },
  { title: 'Golden Hour Tide', caption: 'Barefoot prints that kept laughing at the waves.', dateLabel: 'Beach Day', theme: 'beach' },
  { title: 'Sunset Silhouettes', caption: 'Somewhere between the old year and the new one.', dateLabel: 'December Eve', theme: 'sunset' },
  { title: 'Sparks at Midnight', caption: 'Here is to every loud laugh and soft moment ahead.', dateLabel: 'New Year 2027', theme: 'fireworks' },
  { title: 'Soft Rain & Warmth', caption: 'Sharing one umbrella and wishing the street was longer.', dateLabel: 'Rainy Walk', theme: 'chai' },
  { title: 'First Light Together', caption: 'Watching the sky turn pearl and rose from the sand.', dateLabel: 'New Morning', theme: 'beach' },
];

function sectorOuterPt(deg: number, dFrac: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  const wobble =
    0.05 * Math.sin(a * 2 + 0.5) +
    0.04 * Math.cos(a * 3 - 0.8) +
    0.025 * Math.sin(a * 5 + 1.2);
  const s = dFrac * (1 + wobble);
  return [Math.cos(a) * ISLAND_RADIUS_X * s, Math.sin(a) * ISLAND_RADIUS_Z * s];
}

/**
 * 32 double-sided photo stands (`pub_photo_stand.glb`) — EXACTLY 4 stands placed cleanly
 * in the 4 corners (Inner-Left, Inner-Right, Outer-Left, Outer-Right) of EVERY ONE of the 8 road sectors!
 */
export const POLAROID_MEMORIES: PolaroidMemory[] = Array.from({ length: 8 }, (_, s) => {
  const a0 = s * 45;
  const a1 = (s + 1) * 45;
  const midA = (a0 + a1) * 0.5;
  const [mx, mz] = sectorOuterPt(midA, 0.5);
  const innerMargin = 10.5;
  const outerLeftMargin = a0 === 270 ? 9.5 : 5.5; // clear North Pier curve in S6
  const outerRightMargin = 5.5;
  const rIn = 23.2;
  const dOut = 0.64;

  const corners = [
    { deg: a0 + innerMargin, r: rIn },
    { deg: a1 - innerMargin, r: rIn },
    { deg: a0 + outerLeftMargin, d: dOut },
    { deg: a1 - outerRightMargin, d: dOut },
  ];

  return corners.map((c, ci) => {
    const idx = s * 4 + ci;
    const rad = (c.deg * Math.PI) / 180;
    const [x, z] = c.r ? [Math.cos(rad) * c.r, Math.sin(rad) * c.r] : sectorOuterPt(c.deg, c.d!);
    const seed = MEMORY_SEED_THEMES[idx % MEMORY_SEED_THEMES.length];
    return {
      id: `mem_${idx + 1}`,
      title: seed.title,
      caption: seed.caption,
      dateLabel: seed.dateLabel,
      theme: seed.theme,
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      rotY: Number(Math.atan2(mx - x, mz - z).toFixed(3)),
    };
  });
}).flat();

export const STAR_MEMORIES: StarMemory[] = [
  { id: 'star_1', title: 'This star remembers', caption: 'You, stealing the very last fry off my plate.', x: 53.03, z: 29.42 },
  { id: 'star_2', title: 'This star remembers', caption: 'Sending "goodnight" and talking for two more hours.', x: -55.44, z: -28 },
  { id: 'star_3', title: 'This star remembers', caption: 'Singing the wrong lyrics at the top of our lungs.', x: -50.2, z: 35.36 },
  { id: 'star_4', title: 'This star remembers', caption: 'Finding a cozy corner right when the sky opened up.', x: 43.56, z: -48.08 },
  { id: 'star_5', title: 'This star remembers', caption: 'Counting down to midnight like the whole world paused.', x: 3.68, z: -84.85 },
];

export const QUIZ_QUESTIONS = [
  { q: 'laugh at the worst possible moment?', highlight: 'laugh at the worst possible moment' },
  { q: 'steal the coziest blanket in winter?', highlight: 'steal the coziest blanket' },
  { q: 'take ten minutes just to pick a song?', highlight: 'pick a song' },
  { q: 'say "five more minutes" and sleep an hour?', highlight: 'sleep an hour' },
  { q: 'remember every tiny anniversary date?', highlight: 'remember every tiny date' },
] as const;

export const QUICK_PHRASES = [
  { id: 'hi', text: 'Hi!', emoji: '👋', anim: 'wave' as const },
  { id: 'love', text: 'I love you', emoji: '❤️', anim: 'hug' as const },
  { id: 'hug', text: 'Hug me!', emoji: '🤗', anim: 'hug' as const },
  { id: 'mwah', text: 'Mwah!', emoji: '💋', anim: 'hug' as const },
  { id: 'come', text: 'Come with me', emoji: '👣', anim: 'wave' as const },
  { id: 'dance', text: "Let's dance!", emoji: '🎶', anim: 'dance' as const },
  { id: 'cold', text: 'So cold...', emoji: '❄️', anim: 'idle' as const },
  { id: 'haha', text: 'Hahaha!', emoji: '😄', anim: 'dance' as const },
];

export const EMOJI_REACTIONS = ['😍', '💖', '😆', '😮', '😌', '❄️'];

/** Static collision circles so avatars don't clip through buildings or props. */
export const WORLD_COLLIDERS: ColliderCircle[] = [
  { x: 0, z: 0, r: 3.35 }, // Big Ben plinth base (5.2×5.2m)
  { x: 35.8, z: 24.8, r: 3.0 },
  { x: 10.4, z: 38.2, r: 3.0 },
  { x: -24.2, z: 32.8, r: 3.0 },
  { x: -35.8, z: 22.8, r: 3.1 },
  { x: -36.8, z: -24.2, r: 3.0 },
  { x: -26.2, z: -35.8, r: 3.0 },
  { x: 22.8, z: -34.2, r: 3.1 },
  { x: 35.8, z: -22.2, r: 3.1 },
  { x: -16.8, z: -53.8, r: 2.9 },
  { x: 48.8, z: -25.2, r: 3.1 },
  { x: 13.8, z: -29.8, r: 1.85 },
  { x: 35.6, z: 14.2, r: 1.45 },
  { x: 9.4, z: 7.8, r: 1.35 },
  { x: -9.4, z: 7.8, r: 1.45 },
  { x: 14.8, z: 29.8, r: 0.9 },
  { x: -13.2, z: 30.8, r: 2.8 }, // Chinese Fireworks Shop collider
  // PodMic Dancing Stage rear acoustic-wall colliders ONLY (front walnut deck is 100% walkable!)
  { x: -35.36, z: 12.19, r: 1.15 },
  { x: -34.09, z: 15.68, r: 1.15 },
  { x: -36.63, z: 8.7, r: 1.15 },
];

export const ZONE_AREAS: { name: string; x: number; z: number; r: number }[] = [
  { name: 'Big Ben Plaza', x: 0, z: 5.66, r: 13.5 },
  { name: 'The Dancing Stage', x: -33.2, z: 11.4, r: 9.5 },
  { name: 'ArchCraft Pavilion', x: -14.8, z: -30.5, r: 7.5 },
  { name: 'The Midnight Balloon', x: -34.2, z: -13.2, r: 7.0 },
  { name: 'The Coffee Shop', x: 13.8, z: -29.8, r: 6.5 },
  { name: 'Valentine Photo Studio', x: 31.8, z: -12.6, r: 7.2 },
  { name: 'The Sky Desk', x: 9.4, z: 7.8, r: 4.5 },
  { name: 'The Sunrise Pier', x: 3.68, z: -69.3, r: 13.0 },
  { name: 'The Farewell Fire', x: 35.6, z: 14.2, r: 7.0 },
  { name: 'The Wish Balloons', x: 14.8, z: 29.8, r: 5.5 },
];

export const BURN_CHIPS = [
  'Overthinking',
  'Missing each other',
  'Bad days',
  'Unspoken worries',
] as const;

export const PROMISE_CHIPS = [
  'See each other more',
  'Never sleep angry',
  'One date every week',
  'One big trip',
] as const;

export const STAR_BADGES = [
  'Found one!',
  'Another star!',
  "It's still warm!",
  'Almost there!',
  'Got it!',
] as const;

export const INTERACTABLES: InteractableDef[] = [
  ...POLAROID_MEMORIES.map((m) => ({
    id: `polaroid_${m.id}`,
    label: 'Look at this memory',
    shortLabel: m.title,
    icon: 'memory' as const,
    x: m.x,
    z: m.z,
    radius: 3.1,
    refId: m.id,
  })),
  { id: 'dance_floor', label: 'Start Dancing', shortLabel: 'Dancing Stage', icon: 'dance', x: WORLD_LANDMARKS.danceFloor.audienceX, z: WORLD_LANDMARKS.danceFloor.audienceZ, radius: 5.5 },
  { id: 'plaza_dance', label: 'Dance in the light', shortLabel: 'Big Ben Ring', icon: 'dance', x: 0, z: 11.6, radius: 4.0 },
  { id: 'hot_air_balloon', label: 'Fly the balloon', shortLabel: 'Hot Air Balloon', icon: 'balloon', x: WORLD_LANDMARKS.hotAirBalloon.x, z: WORLD_LANDMARKS.hotAirBalloon.z, radius: 4.0 },
  { id: 'rowboat', label: 'Ride the boat', shortLabel: 'Moonlit Rowboat', icon: 'boat', x: WORLD_LANDMARKS.rowboatDock.x, z: WORLD_LANDMARKS.rowboatDock.z, radius: 6.2 },
  { id: 'quiz_stage', label: 'Explore ArchCraft', shortLabel: 'ArchCraft Pavilion', icon: 'quiz', x: WORLD_LANDMARKS.quizStage.x, z: WORLD_LANDMARKS.quizStage.z + 2.4, radius: 4.8 },
  { id: 'chai_stall', label: 'Visit Coffee Shop', shortLabel: 'The Coffee Shop', icon: 'chai', x: WORLD_LANDMARKS.chaiStall.x, z: WORLD_LANDMARKS.chaiStall.z + 2.8, radius: 4.5 },
  { id: 'photo_booth', label: 'Enter Photo Studio', shortLabel: 'Photo Studio', icon: 'photo', x: WORLD_LANDMARKS.photoBooth.x, z: WORLD_LANDMARKS.photoBooth.z + 2.2, radius: 4.4 },
  { id: 'campfire', label: 'Sit by the fire', shortLabel: 'The Farewell Fire', icon: 'fire', x: WORLD_LANDMARKS.campfire.x - 1.6, z: WORLD_LANDMARKS.campfire.z + 0.7, radius: 3.4 },
  { id: 'campfire_burn', label: 'Burn what hurt', shortLabel: 'Farewell Fire Ritual', icon: 'fire', x: WORLD_LANDMARKS.campfire.x + 1.4, z: WORLD_LANDMARKS.campfire.z - 0.7, radius: 3.4 },
  { id: 'skywrite', label: 'Write a Message', shortLabel: 'Sky Desk', icon: 'draw', x: WORLD_LANDMARKS.skyWriteEasel.x, z: WORLD_LANDMARKS.skyWriteEasel.z + 1.9, radius: 4.5 },
  { id: 'lantern_table', label: 'Make a promise', shortLabel: 'Lantern Table', icon: 'lantern', x: WORLD_LANDMARKS.lanternTable.x, z: WORLD_LANDMARKS.lanternTable.z, radius: 3.5 },
  { id: 'pier_bench', label: 'Sit by the sea', shortLabel: 'The Sunrise Pier', icon: 'seat', x: 3.68, z: -85.14, radius: 4.8 },
  { id: 'pier_letter', label: 'Read the letter', shortLabel: 'Pier Letter Box', icon: 'letter', x: 1.98, z: -81.46, radius: 2.4 },
  { id: 'wish_balloons', label: 'Pop the wish balloons', shortLabel: 'The Wish Balloons', icon: 'pop', x: WORLD_LANDMARKS.wishBalloons.x, z: WORLD_LANDMARKS.wishBalloons.z, radius: 3.1 },
  { id: 'firework_rack', label: 'Shoot Fireworks!', shortLabel: 'Fireworks Shop', icon: 'firework', x: WORLD_LANDMARKS.fireworkRack.x, z: WORLD_LANDMARKS.fireworkRack.z + 3.4, radius: 5.5 },
];

/** 34 coastal palm trees (1.0× scale) spaced around the expanded beach & meadows */
export const PALM_POSITIONS: { x: number; z: number; scale: number; lean: number; rotY: number }[] = [
  { x: 19.52, z: 56.85, scale: 1.05, lean: 0.16, rotY: 0.8 },
  { x: 31.82, z: 52.61, scale: 1.12, lean: 0.18, rotY: 1.9 },
  { x: 47.8, z: 45.25, scale: 1.02, lean: 0.14, rotY: 2.6 },
  { x: 58.69, z: 32.81, scale: 1.10, lean: 0.18, rotY: 0.3 },
  { x: 63.64, z: 16.97, scale: 1.06, lean: 0.16, rotY: 1.1 },
  { x: 64.77, z: 1.41, scale: 1.14, lean: 0.20, rotY: 2.2 },
  { x: 62.23, z: -15.84, scale: 1.08, lean: 0.16, rotY: 3.5 },
  { x: 56.29, z: -31.11, scale: 1.02, lean: 0.15, rotY: 4.1 },
  { x: 47.8, z: -44.12, scale: 1.12, lean: 0.17, rotY: 5.0 },
  { x: 34.65, z: -53.03, scale: 1.04, lean: 0.14, rotY: 0.6 },
  { x: 20.51, z: -56.29, scale: 1.10, lean: 0.16, rotY: 1.7 },
  { x: -11.6, z: -56.85, scale: 1.06, lean: 0.14, rotY: 2.9 },
  { x: -27.15, z: -53.74, scale: 1.14, lean: 0.19, rotY: 3.8 },
  { x: -43.84, z: -47.38, scale: 1.06, lean: 0.13, rotY: 4.6 },
  { x: -55.86, z: -35.36, scale: 1.15, lean: 0.18, rotY: 5.4 },
  { x: -62.51, z: -19.52, scale: 1.00, lean: 0.15, rotY: 0.4 },
  { x: -64.35, z: -3.11, scale: 1.08, lean: 0.17, rotY: 1.5 },
  { x: -63.36, z: 13.86, scale: 1.02, lean: 0.15, rotY: 2.8 },
  { x: -60.5, z: 38.2, scale: 1.10, lean: 0.16, rotY: 3.2 },
  { x: -50.2, z: 44.12, scale: 1.04, lean: 0.14, rotY: 1.1 },
  { x: -23.76, z: 55.86, scale: 1.06, lean: 0.15, rotY: 4.3 },
  // Inner accent groves (generous clearance from cottages, plaza & paths)
  { x: -28.57, z: -5.94, scale: 0.94, lean: 0.10, rotY: 2.1 },
  { x: 26.87, z: -7.78, scale: 0.96, lean: 0.11, rotY: 0.9 },
  { x: 31.11, z: 22.63, scale: 0.92, lean: 0.10, rotY: 3.4 },
  { x: -29.0, z: 21.8, scale: 0.95, lean: 0.12, rotY: 4.9 },
  { x: 13.8, z: -56.5, scale: 0.92, lean: 0.11, rotY: 1.3 },
  { x: -20.5, z: -52.5, scale: 0.96, lean: 0.12, rotY: 5.2 },
  { x: 51.2, z: -33.5, scale: 0.94, lean: 0.11, rotY: 2.4 },
  { x: -53.5, z: 36.2, scale: 0.96, lean: 0.12, rotY: 3.7 },
  { x: 59.0, z: 24.5, scale: 0.90, lean: 0.10, rotY: 0.5 },
  { x: -20.93, z: 47.8, scale: 0.98, lean: 0.12, rotY: 1.8 },
  { x: 24.5, z: 53.5, scale: 0.96, lean: 0.11, rotY: 4.0 },
  { x: -49.5, z: -34.5, scale: 0.94, lean: 0.10, rotY: 2.9 },
  { x: 58.5, z: -16.8, scale: 0.92, lean: 0.11, rotY: 5.5 },
];

/** Combined runtime colliders: static buildings/props + palm trunk bases (canopy stays walkable!). */
export const TRUNK_COLLIDERS: ColliderCircle[] = PALM_POSITIONS.map((p) => ({
  x: p.x,
  z: p.z,
  r: 0.42 * p.scale,
}));

export const ALL_COLLIDERS: ColliderCircle[] = [...WORLD_COLLIDERS, ...TRUNK_COLLIDERS];

/** Connected district path network across the 102×98 m island. */
export const PATH_SEGMENTS: { from: [number, number]; to: [number, number]; width: number }[] = [
  { from: [0, 17.25], to: [0, 57.28], width: 4.6 }, // Main South Avenue through Balloon Arch
  { from: [-16.26, 7.35], to: [-32.81, 12.45], width: 2.8 }, // Plaza -> Dance Floor
  { from: [-38.18, 21.5], to: [-39.32, 47.38], width: 2.6 }, // Dance Floor -> SW Rowboat Dock
  { from: [-11.03, 33.23], to: [-34.22, 40.73], width: 2.5 }, // South-West Promenade
  { from: [-11.6, -13.01], to: [-23.33, -24.75], width: 2.7 }, // Plaza -> Quiz Stage
  { from: [-29.42, -25.46], to: [-43.13, -20.08], width: 2.5 }, // Quiz -> Hot Air Balloon
  { from: [-43.13, 8.49], to: [-46.67, -13.44], width: 2.3 }, // West Loop
  { from: [2.26, -17.54], to: [3.68, -51.62], width: 3.1 }, // Plaza -> Sunrise Pier
  { from: [5.09, -23.33], to: [15.27, -33.94], width: 2.5 }, // North -> Chai District
  { from: [14.42, -12.02], to: [29.98, -24.32], width: 2.6 }, // Plaza -> Photo Booth
  { from: [19.09, -35.36], to: [28.99, -28.57], width: 2.3 }, // Chai <-> Photo loop
  { from: [16.97, 3.68], to: [33.66, 7.07], width: 2.6 }, // Plaza -> Sky Desk
  { from: [37.9, 5.37], to: [46.95, -3.54], width: 2.3 }, // Sky Desk -> Lantern Table
  { from: [14.14, 11.6], to: [41.3, 23.33], width: 2.6 }, // Plaza -> Bonfire Beach
  { from: [8.2, 30.41], to: [20.51, 35.36], width: 2.3 }, // South-East -> Wish Balloons
  { from: [24.32, 34.65], to: [39.88, 26.59], width: 2.3 }, // Wish Balloons <-> Bonfire
];
