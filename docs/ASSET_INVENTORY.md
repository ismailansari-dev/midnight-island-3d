# Asset Inventory — Midnight Island 3D

All runtime 3D assets, textures, Polaroid illustrations, and audio cues are **100% originally generated procedurally** inside this repository (zero copyrighted third-party models, zero copied real-person photographs, zero external CDN dependencies that could break offline).

| Category | Asset | Source / Generation | License | Notes |
|---|---|---|---|---|
| Terrain | Island plateau + sandy beach mesh | `src/world/terrain.ts` (procedural displaced geometry + vertex colors) | Original | Paired with analytic `getTerrainHeight(x, z)` |
| Ocean | Animated stylized sea + shoreline foam | `src/world/Ocean.tsx` (custom GLSL ShaderMaterial) | Original | Moonlight shimmer + shallow turquoise ring |
| Architecture | Clock Tower + Photo-Collage Disco Ball | `src/world/ClockTower.tsx` + `src/utils/textures.ts` | Original | Rotating hands, glowing windows, shattering ball VFX |
| Architecture | 4 Pastel Beach Cottages | `src/world/Buildings.tsx` | Original | Corrugated roofs, porches, flower boxes, warm windows |
| Landmarks | 2026→2027 Balloon Arch, Plaza, Pier, Rowboat Dock | `src/world/Landmarks.tsx` | Original | Matches layout & proportions from `cinematic_004` |
| Interactive | Hot Air Balloon, Rowboat, Dance Floor, Quiz Stage, Chai Stall, 2027 Photo Booth, Campfire, Sky-Writing Easel, Lantern Table, Wish Balloons, Firework Rack | `src/world/InteractiveZones.tsx` & `src/world/Rides.tsx` | Original | Every zone genuinely interactive |
| Vegetation | Stylized Palm Trees, Flowering Low-Poly Bushes, Grass Tufts, Shoreline Boulders | `src/world/Vegetation.tsx` | Original | Gentle wind animation & instanced tufts |
| Characters | Chibi Couple Avatars (`Alex` & `Maya`) | `src/characters/ChibiAvatar.tsx` | Original | Articulated head, eyes, hair/beanie, scarf, coat/puffer, limbs, boots |
| Textures | Cobblestone, wood planks, clock face, striped awnings, photo collage atlas, 8 illustrated romantic Polaroid memories | `src/utils/textures.ts` (Canvas2D PBR generators) | Original | Custom user photo upload also supported in Settings |
| Audio | Ocean waves, warm night pad, campfire crackle, chimes, firework boom, balloon pop, camera shutter | `src/utils/audio.ts` (Web Audio API synthesizer) | Original | Zero external MP3s, muted cleanly until user interacts |
| UI Icons | Interface icons | `lucide-react` | ISC | Clean vector icons |
| Reference | Extracted reference frames & contact sheets | `docs/reference/` (user-provided ZIP) | User reference only | **Not bundled** into `dist/` build |
