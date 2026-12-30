# Reference Object Map — Midnight Island 3D

Coordinates use meters relative to Clock Tower Plaza center `(0, 0, 0)`. `+X` = East, `-X` = West, `+Z` = South (Entrance), `-Z` = North (Rear Sea).

| Category | Object / Landmark | World Position `(x, y, z)` | Reference Frames | Notes |
|---|---|---|---|---|
| **Terrain** | Main grassy island plateau | `(0, 0, 0)` R ≈ 22 m | `cinematic_004`, `gameplay_084` | Organic curved shoreline, gentle grassy elevation above beach |
| **Beach** | Warm sandy beach ring | `(0, -0.3, 0)` R ≈ 22–28.5 m | `cinematic_004`, `gameplay_048`, `gameplay_081` | Slopes smoothly beneath turquoise water |
| **Ocean** | Animated stylized ocean plane + foam rim | Y = `-0.55` (R = 260 m) | `gameplay_014`, `gameplay_048`, `gameplay_063` | Custom shader w/ waves, moonlight shimmer, shallow aqua ring, shoreline foam |
| **Ocean** | Distant silhouetted mountain ring + city lights | R ≈ 160 m | `gameplay_048`, `gameplay_063`, `gameplay_069` | Low indigo hills across horizon with twinkling dots |
| **Architecture** | Grand Clock Tower | `(0, 0, 0)` | `gameplay_002`, `cinematic_004`, `cinematic_018` | Focal landmark; photo-collage disco ball on tall gold mast |
| **Landmark** | Circular Stone Plaza & Dance-in-the-Light rings | `(0, 0.04, 0)` R = 9.0 m | `gameplay_024`, `gameplay_029`, `cinematic_026` | Radial teal tile band, twin glowing rings at `(±2.4, 0, 5.2)` |
| **Landmark** | 2026→2027 Balloon Arch | `(0, 0, 17.5)` | `cinematic_004`, `gameplay_085` | Straddles South cobblestone entrance avenue |
| **Landmark** | Hot Air Balloon & Launchpad | `(-15.5, 0, -7.5)` | `gameplay_058`, `gameplay_063`, `gameplay_084` | Raised circular teal-lit pad + soaring ride spline |
| **Architecture** | Cottage 1 — Cream + Teal Roof | `(-18.5, 0, 1.5)` | `gameplay_008`, `gameplay_063` | Behind LED Dance Floor on West lawn |
| **Architecture** | Cottage 2 — Blue + Red-Striped Roof | `(-9.5, 0, -17.0)` | `gameplay_048`, `gameplay_058`, `gameplay_068` | Near NW beach behind Hot Air Balloon |
| **Architecture** | Cottage 3 — Pink + Teal Roof | `(14.5, 0, -13.0)` | `gameplay_071`, `gameplay_076` | East-North beach near Pier & 2027 Booth |
| **Architecture** | Cottage 4 — Lavender + Teal Roof | `(18.0, 0, -1.5)` | `gameplay_076`, `gameplay_084` | East lawn near Lantern Table |
| **Interactive** | LED Dance Floor + Truss & Speakers | `(-13.5, 0, 5.5)` | `gameplay_008`, `gameplay_084` | 7×7 glowing tiles, dual DJ speakers, hanging lantern ball |
| **Interactive** | "You or me?" Couple Quiz Stage | `(-8.0, 0, -9.5)` | `gameplay_053`, `gameplay_084` | Blue & pink podiums, purple bulb marquee sign |
| **Interactive** | Chai Market Stall | `(4.5, 0, -13.5)` | `gameplay_073`, `gameplay_084` | Striped red-white awning, teal counter, kettle, stools |
| **Interactive** | 2027 Photo Booth Stage + Tripod | `(10.5, 0, -10.0)` | `gameplay_073`, `gameplay_074`, `gameplay_075` | Striped pink backdrop, glowing 2027, balloon columns, bench |
| **Interactive** | Wooden Pier ("The Midnight Pier") | `(1.5, 0, -21.5)` | `gameplay_014`, `gameplay_076`, `gameplay_084` | Rope & globe-lantern posts extending North into sea + end bench |
| **Interactive** | Rowboat Dock & Moonlit Rowboat | `(-12.5, 0, 20.5)` | `gameplay_081`, `cinematic_008` | Low plank ramp SW into shallow water + fairy-lit teal boat |
| **Interactive** | Beach Campfire + Log Benches | `(16.5, -0.1, 8.5)` | `cinematic_010`, `gameplay_042` | Stone ring, warm flame, sparks, two log benches, hearts |
| **Interactive** | Sky-Writing Easel & Giant Pencil | `(12.5, 0, 2.5)` | `gameplay_038`, `cinematic_016` | Interactive drawing canvas casting glowing heart/lines into sky |
| **Interactive** | Lantern Launch Table | `(16.5, 0, 2.5)` | `gameplay_071`, `gameplay_076` | Releases glowing floating sky lanterns |
| **Interactive** | Wish Balloon Box | `(7.5, 0, 12.5)` | `gameplay_078`, `gameplay_085` | Wooden crate with 6 pastel balloons to pop |
| **Interactive** | Firework Launch Rack | `(-10.5, 0, 12.5)` | `gameplay_034` | Wooden rack holding colorful firework tubes |
| **Props** | Polaroid Memory Stands (×8) | Avenue `(±3.9, 0, 10.5)`, `(±3.9, 0, 14.5)`, plus Pier, Balloon, Chai, Campfire | `gameplay_019`, `gameplay_034`, `gameplay_048`, `gameplay_073` | Wooden H-frames with twin glowing bulbs & custom illustrated memories |
| **Props** | String-Light Poles & Bunting | Around plaza ring & avenue | `gameplay_002`, `gameplay_019`, `cinematic_002` | Sagging parabolic garlands + colorful triangular pennants |
| **Props** | Globe Streetlamps (×14) | Along curved paths & pier | `gameplay_008`, `gameplay_014`, `gameplay_053` | Dark iron post + glowing warm sphere |
| **Vegetation** | Stylized Palm Trees (×26) | Beach perimeter ring | `cinematic_004`, `gameplay_048`, `gameplay_063` | Curved segmented trunks + 7 arching fronds casting star shadows |
| **Vegetation** | Flowering Low-Poly Bushes & Grass Tufts | Around paths, cottages, plaza | `gameplay_008`, `gameplay_053`, `gameplay_076` | Instanced multi-faceted clusters w/ pink/yellow/white blossoms |
| **Vegetation** | Shoreline Faceted Boulders | Around sandy water edge | `cinematic_004`, `gameplay_048`, `gameplay_081` | Low-poly cool-gray angular rocks |
| **Lighting** | Crescent Moon + Starfield + Hemisphere + Warm Lights | Sky dome | `gameplay_038`, `cinematic_010`, `cinematic_016` | Deep indigo zenith `#0C1338` → twilight horizon `#27346E`; crisp moon directional shadow |
| **Interactive** | Collectible Golden Stars (×5) | Scattered across scenic corners | `gameplay_024`, `gameplay_042` | Trigger Airmail Postcard Star Memory popups |
| **Characters** | Chibi Couple Avatars (Alex & Maya) | Spawn `(±0.9, 0, 14.5)` facing Clock Tower | `gameplay_019`, `gameplay_053`, `cinematic_003` | Full articulated hierarchical rigged 3D avatars w/ smooth animation blending |
| **UI** | Objectives, Minimap, Right Action Stack, Joystick, Contextual Action | Viewport overlay | `gameplay_008`, `gameplay_019`, `cinematic_006` | Frosted indigo glass panels & golden circular contextual button |
| **Cinematic** | Midnight Countdown + Shattering Photo Ball + Heart + Name Skywriting | Clock Tower sky | `cinematic_001`–`cinematic_031` | Timeline-driven real-time 3D camera + VFX sequence |
