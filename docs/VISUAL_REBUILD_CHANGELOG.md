# Visual Rebuild Changelog

Major reconstruction pass addressing every discrepancy logged in `docs/CURRENT_BUILD_VISUAL_AUDIT.md`:

1. **Sky, Clouds & Coastal Mountains (`src/world/NightSky.tsx`)**
   - Replaced harsh single volcano cone peak with **two low, rolling, layered coastal mountain silhouettes** blending smoothly into twilight mist (`f_0648`).
   - Added **FBM wispy moonlit clouds**, multi-tint pinpoint starfield (`1,100` stars), and pure alpha-masked luminous crescent moon sprite.
2. **Organic Ocean Shader (`src/world/Ocean.tsx`)**
   - Removed artificial sine polka-dot ripple grid (`sin(x)*sin(z)`).
   - Replaced with **4-octave rotated FBM noise wave field**, smooth turquoise lagoon transition, natural double shoreline foam wave ribbons, and perturbed-normal moonlight specular shimmer.
3. **Curved Tropical Palm Trees, Bushes & Foliage (`src/world/Vegetation.tsx`)**
   - Replaced blocky flat green rectangles with **9 sculpted arching, V-folded, tapered, drooping palm frond ribbons** per tree.
   - Replaced segmented cylindrical stacked poles with smooth **`TubeGeometry` curved trunks** featuring ribbed palm bark canvas textures.
   - Upgraded angular dodecahedron bushes to **soft rounded multi-lobe clusters** with dainty 5-point pastel blossoms and smooth coastal boulders.
4. **Catenary String-Light Wires, Pennants, Balloon Arch & Cottages (`src/world/LandmarksAndProps.tsx`)**
   - Added **real sagging `TubeGeometry` dark catenary cables** connecting every pole pair + rope curves on `The Sunrise Pier`.
   - Replaced giant upside-down cones & opaque balls with **tiny delicate warm fairy bulbs** (`r=0.055`), soft subtle halos, and **small dainty flat fabric triangular pennants** properly attached along the wire.
   - Rebuilt **`2026` Balloon Arch** as a clean glossy-satin **3-strand spiral garland** with glowing crown typography.
   - Upgraded all **4 Pastel Cottages** with base skirting, roof eaves overhang, ridge cap beams, framed doors, and glowing cross-mullion windows.
5. **Clock Tower & Photo-Collage Disco Ball (`src/world/ClockTower.tsx`)**
   - Added **cream arched door molding, inset walnut door panel details, brass doorknob**, **framed cross-mullion glowing side windows**, and a **crisp white geodesic wireframe cage** wrapping the spinning Photo-Collage Disco Ball.
6. **Plush Sculpted Chibi Avatars (`src/characters/ChibiAvatar.tsx`)**
   - Rebuilt facial details (button nose, glossy layered anime iris eyes w/ dual catchlights, curved eyebrows, soft blush, warm smile).
   - Added sculpted flowing wavy hair locks & bangs (Maya), layered messy curls (Alex), ribbed rose-pink knit beanie w/ rolled cuff & fluffy pom-pom, thick knit scarves w/ **fringed hanging tails**, puffer hood/zipper/pockets (Alex), belted double-breasted cream coat w/ brass buckle (Maya), sleeve/trouser cuffs, and **laced boots with rubber soles**.
7. **Painterly Storybook Polaroid Illustrations (`public/polaroids/`, `src/utils/textures.ts`, `src/ui/Modals.tsx`)**
   - Replaced crude clip-art shapes on Polaroid stands, modal viewers, and the Clock Tower Disco Ball atlas with **original generated painterly storybook artworks** (zero personal photos copied).
