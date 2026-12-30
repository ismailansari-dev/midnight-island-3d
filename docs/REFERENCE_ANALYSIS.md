# Reference Analysis — Midnight New Year Social World

> **Source Availability Note:** The original MP4 video files (`90571.mp4`, 447.98s gameplay; `90572.mp4`, 30.87s cinematic reel) were **not attached** to this session's upload. Analysis is based strictly on the supplied `social_world_reference_frame_pack-4.zip`, which contains:
> - `01_main_gameplay/` — 90 cropped gameplay frames sampled every 5 seconds (`gameplay_001_0000.0s.jpg` – `gameplay_090_0445.0s.jpg`)
> - `02_cinematic_reel/` — 31 portrait cinematic frames sampled every 1 second (`cinematic_001_0000.0s.jpg` – `cinematic_031_0030.0s.jpg`)
> - `01_main_gameplay_contact_sheet.jpg` & `02_cinematic_contact_sheet.jpg`
> - `README_REFERENCE_GUIDE.md`
>
> Motion details between sampled frames (exact walk-cycle timing, easing curves, audio cues, and soundtrack) are **uncertain** and documented honestly rather than invented.

## A. World Structure

The world is a stylized **cozy tropical-at-midnight New Year island** surrounded by a calm turquoise-to-deep-indigo ocean and a distant silhouetted mountain archipelago twinkling with tiny shoreline lights.

- **Overall shape:** Softly rounded oval/kidney island (~58 m × 52 m playable footprint) with a slightly raised grassy interior (+0.65 m above sand edge) blending softly into a wide warm sandy beach rim sloping beneath shallow turquoise water.
- **Coordinate convention (implemented):** `+Z` = South (Entrance Balloon Arch & main Polaroid Avenue); `-Z` = North (Chai Stall, 2027 Photo Booth, Wooden Pier); `-X` = West (LED Dance Floor, "You or me?" Stage, Hot Air Balloon Launchpad, Rowboat Dock SW); `+X` = East (Beach Campfire, Sky-Writing Easel, Lantern Launch Table, Wish Balloons, Pastel Cottages).
- **Path network:** Warm beige/cream curved cobblestone paths radiate from the central **Circular Clock Tower Plaza** to:
  1. South Entrance Avenue (bordered by Polaroid Memory Frames and string-light poles under the `2026` balloon arch)
  2. West to LED Dance Floor & "You or me?" Quiz Stage
  3. West-Northwest to Hot Air Balloon Launchpad
  4. North-Northeast to Chai Stall, 2027 Photo Booth & Wooden Pier
  5. East-Southeast toward Lantern Table, Sky-Writing Easel, Wish Balloons & Beach Campfire
  6. Southwest sandy path to the Rowboat Dock

## B. Environment Inventory

| Object | Visual Description | Relative Scale | Placement | Shape / Material / Color | Lighting / Animation | Priority |
|---|---|---|---|---|---|---|
| **Clock Tower** | Tapered square cream base, dark teal plinth + gold molding, arched brown door with gold knob, frosted side windows, wider upper square clock box with 4 gold-rimmed clocks, teal pyramid roof + gold trim, tall gold finial pole holding photo-collage disco ball | ~11 m tall (+6 m pole & 2.6 m ball) | Plaza center `(0, 0)` | Matte plaster cream `#EFECE4`, teal `#145F66`, gold `#D4A843`, walnut door `#5A3320` | Glowing warm windows & clock faces; rotating clock hands & gently spinning disco ball; shatters in Midnight Finale | Essential |
| **Circular Stone Plaza** | Concentric beige stone disc with stepped clock pedestal, radial teal-blue square block ring, dual glowing Dance-in-the-Light rings (blue & pink) | Radius ~9 m | Under Clock Tower | Stone `#D9D2C5`, teal tiles `#3B8EA5` | Soft pulsing particle rings | Essential |
| **2026 Balloon Arch** | Twin striped teal/white base columns curving overhead with colorful balloons & glowing white `2026` numerals | ~7 m wide × 5.2 m tall | South avenue entrance `(0, 17)` | Matte/satin balloons (coral, yellow, teal, blue, purple, cream) | Subtle floating sway; morphs to `2027` in finale | Essential |
| **Polaroid Memory Stands** | Two brown wooden posts with warm globe bulbs at tops holding a slightly tilted white Polaroid frame | ~2.6 m wide × 3.2 m tall | Lining South avenue + near pier, balloon, cottages | Wood `#6B442A`, white card `#F6F4EF` | Warm bulb glow, golden ring marker on ground until viewed | Essential |
| **LED Dance Floor** | Raised dark-framed grid platform (7×7 tiles) of vibrant glowing tiles, flanked by two black speaker towers under white truss frame with white disco lantern & bunting | ~8.5 m × 8.5 m | West plaza `(-14.5, 4)` | Dark frame `#1A1D2B`; glowing teal, yellow, crimson, violet, cobalt, orange tiles | Color-cycling pulsing tiles + bouncing speaker cones | Essential |
| **You or Me? Quiz Stage** | Raised cream circle with blue & pink circular podiums, white frame & purple bulb-lined marquee banner reading `You or me?` | Radius ~3.2 m | NW of plaza `(-8.5, -9)` | Cream pad `#DDD8CC`, blue `#3B82C6`, pink `#D85A91`, purple marquee `#6A325C` | Marquee bulbs chase warmly | Essential |
| **Hot Air Balloon** | Circular stone launchpad with glowing teal ring & rim lights; checkered colorful envelope (purple, blue, green, yellow, red, white), burner glow, woven brown basket w/ bench & 4 guide ropes | Envelope Ø 5.2 m, total ~11 m tall | West-NW edge `(-16.5, -8.5)` | Satin fabric panels, wicker `#5E381E`, warm burner emissive | Gentle idle bobbing; full soaring ride over island & sea with fireworks | Essential |
| **Beach Cottages (×4)** | Small cozy cottages with wooden porch deck, white door w/ gold knob, warm glowing window w/ pastel flower box, corrugated pitched roof & porch globe | ~4.2 m × 3.8 m × 3.8 m | NW (cream/teal), NNW (blue/red-stripe), NNE (pink/teal), E (lavender/teal) | Pastel stucco walls + corrugated roofs | Warm interior window glow & porch light | Essential |
| **Chai Market Stall** | Teal wooden front counter, cream wood top, round teapot, tiny chai glasses, snack plate, red-white scalloped awning, 2 round stools (yellow & magenta) | ~3.6 m wide × 2.8 m tall | North behind plaza `(4.5, -13)` | Teal `#197B86`, awning `#E24A5C`/`#F8F4EE`, warm wood | Steam particles rising from teapot | Essential |
| **2027 Photo Booth** | Wooden deck, pink-white vertically striped backdrop, glowing white `2027` serif text, rainbow balloon columns both sides, pale blue bench, wooden tripod camera | ~4.6 m wide × 3.6 m tall | NE of plaza `(11.5, -9.5)` | Wood `#B89B7A`, pink stripes `#F0A4AE`/`#F8E1E4`, balloons | Floating pink heart particles & camera flash burst on snap | Essential |
| **Wooden Pier** | Elevated wooden plank boardwalk extending into turquoise sea with rope-linked lantern posts & bench at end | ~3.6 m wide × 13 m long | NE shoreline `(13, -18)` | Warm wood planks `#8D6641`, dark brown posts | Warm glowing post bulbs, water reflections | Essential |
| **Rowboat & Dock** | Low boardwalk ramp into shallow water; teal low-poly wooden rowboat with two timber poles strung with glowing fairy lights & bow lantern | Ramp 7 m, boat 3.8 m | SW shoreline `(-15, 16)` | Teal hull `#1C6F72`, warm inner wood `#C99F6E` | Gentle bobbing; romantic ocean ride around island | Essential |
| **Beach Campfire** | Circle of faceted gray stones, crossed wooden logs, warm layered flame & sparks, two curved log benches facing fire | Fire Ø 2 m, seating Ø 5 m | East-SE beach `(17, 7)` | Rocks `#7D828E`, logs `#7D4D2F`, warm orange-yellow flame | Flickering firelight, rising sparks & pink hearts | Essential |
| **Sky-Writing Easel** | Slanted wooden drawing table with dark navy canvas & floating oversized yellow pencil beside it | Table ~2.4 m wide; pencil ~3 m | East-NE grass `(12.5, 2.5)` | Wood `#6B442A`, yellow pencil `#F2BD39` w/ pink eraser | Interactive drawing projects glowing strokes into night sky! | Essential |
| **Lantern Launch Table** | Wooden table under 2-post string-light frame holding glowing paper lanterns waiting to be released | ~3 m wide | East beach `(16.5, -2.5)` | Warm wood, glowing amber paper `#FFD580` | Releases ascending floating lanterns into sky | Essential |
| **Wish Balloons & Firework Rack** | Brown wooden crate with 6 rising pastel balloons (purple, coral, yellow, peach); wooden rack with colorful cylindrical firework tubes | Crate ~1.3 m; tubes ~1 m | SE near arch `(6.5, 11.5)` & SW grass `(-10.5, 12.5)` | Pastel latex balloons, painted cardboard tubes | Popping wish balloons spawns hearts/confetti; fireworks launch bursts | Essential |
| **String-Light Poles & Streetlamps** | Cream poles with teal bases and gold caps connected by sagging warm fairy light garlands & colorful bunting triangles; classic dark-pole globe streetlamps | Poles 4.8 m; lamps 3.2 m | Along plaza, avenue, dance floor, beach | Cream `#E6E2DA`, dark iron `#2D3340`, glowing `#FFF3CE` | Subtle warm glow halos & gentle sway | Essential |
| **Palm Trees, Shrubs, Grass & Rocks** | Curved segmented brown trunks with 7-frond arching green canopies casting crisp star shadows; faceted low-poly bushes studded with pastel pink/yellow/white flowers; tufted grass blades; faceted shoreline boulders | Palms 5–8 m tall | Perimeter beach & lawn clusters | Trunk `#6A462C`, fronds `#469452`, bushes `#3B7A43`, rocks `#7A808E` | Gentle wind sway on palm fronds | Essential |
| **Collectible Stars (×5)** | Floating spinning glowing golden 4-point stars hidden near landmarks | ~0.7 m | 5 scenic spots around island | Emissive gold `#FFE07D` | Bobbing, rotating sparkle aura; opens Airmail Postcard | Essential |

## C. Character Analysis

- **Style & Proportions:** Chibi/stylized cute 3D avatars, ~1.55 m tall, **head-to-body ratio ~1:2.2** (large rounded head, soft expressive anime-inspired eyes with bright catchlights, rosy cheeks, tiny nose/smile, chunky hands & boots).
- **Avatar 1 (Default "Alex"):** Messy curly dark-brown hair tufts, cream/peach chunky knit scarf, hooded dark-teal puffer jacket (`#176A6E`) with side pockets, dark navy cuffed jeans (`#1F2430`), brown lace-up boots (`#6B3A24`).
- **Avatar 2 (Default "Maya"):** Oversized rose-pink ribbed knit beanie (`#C95D82`) with fluffy pom-pom, long wavy dark-brown hair flowing past shoulders, burgundy/rose knit scarf (`#913250`), cream/tan belted winter coat (`#D6BDA8`) with buttons & pockets, dark pants, brown ankle boots.
- **Animation states:** Idle breathing & gentle head glance, walk cycle (alternating leg swing + arm pump + slight torso bob), run cycle (faster lean + stride), jump/land arc, sitting (balloon basket, rowboat, campfire log, 2027 booth bench), dancing (bouncy rhythmic sway & arm waves), waving, hugging/holding hands (closer coupled stance w/ heart particles).

## D. Camera Analysis

- **Gameplay:** Smooth third-person follow camera slightly behind and elevated (~38–42° downward pitch, distance ~8.5 m, height ~4.4 m, FOV 48°). Allows mouse drag / touch drag orbit + wheel zoom + automatic gentle smoothing and terrain/building floor clamping.
- **Activity framing:** Automatic smooth cinematic transition cameras for Hot Air Balloon ride (orbiting & sweeping panoramic view over island + clock tower), Rowboat ride (romantic close-up bow-angle with lantern & sea shimmer), Campfire sit (cozy side-back view with moon + fire), 2027 Photo Booth (front portrait framing), Quiz Stage (front stage framing), Sky-Writing Easel (over-shoulder looking up at sky heart).

## E. Cinematic Analysis (from 31 frames of `90572.mp4`)

See `docs/CINEMATIC_SCENE_BREAKDOWN.md` for the full second-by-second breakdown. Note: Promotional Hinglish captions, social CTA ("COMMENT 2027"), and real-person photos are intentionally replaced with clean customizable romantic presentation per `README_REFERENCE_GUIDE.md`.

## F. UI Analysis

- **Top-left:** Glassy dark-indigo objective tracker (3 items with circular icons, labels, progress counts `0/3`, `0/2`, `0/5`, thin white/gold progress bars):
  1. `Look back at us` (Polaroid memories)
  2. `Try both rides` (Balloon + Rowboat)
  3. `Play together` (Activities)
- **Top-center (contextual):** Subtle floating serif subtitle/prompt line during activities, e.g., `"Write our names in the air..."` or `"Listen... the fire and the sea at the same time."`
- **Top-right:** Three dark frosted icon buttons (Invite/Multiplayer room, Photo/Camera mode, Settings) beside the **circular translucent minimap** showing island silhouette, paths, player arrow, and landmark icons!
- **Right-side vertical stack:** Voice/Mic button (with lock/status dot), Chat/Emote button, Magic Wand / Fireworks / Midnight Countdown button, Hold Hands / Couple Action button!
- **Bottom-left:** Clean translucent circular virtual movement joystick (desktop WASD also supported silently without clutter; visible on touch/mobile or toggleable).
- **Bottom-right:** Contextual golden circular action button with label (e.g., `Dance together`, `Look at this memory`, `Fly the balloon`, `Ride the boat`, `Sit by the fire`, `Pop the wish balloons`, `Grab a chai`, `Take a photo`, `Draw in the sky`, `Launch a lantern`).
- **Modals/Cards:**
  - **Emote / Quick-Chat Picker:** White rounded card with row of 6 cute emoji reaction icons + 2×4 grid of quick phrases (`Hi!`, `I love you`, `Hug me!`, `Mwah!`, `Come with me`, `Let's dance!`, `So cold...`, `Hahaha!`) plus live chat input tab.
  - **Airmail Postcard Star Memory:** White card with red/blue diagonal striped airmail border, crimson serif headline `"This star remembers"`, italic memory caption.
  - **Polaroid Viewer:** Slightly tilted white Polaroid frame with illustrated memory image, handwritten-style caption & heart toggle.
  - **"You or me?" Quiz Card:** Bottom white rounded modal with `"1 of 5"`, prompt question, twin blue & pink glossy buttons, `"Stop playing"` pill.
  - **Title Overlay (spawn):** Serene camera framing Clock Tower with editable couple names above `"Our Midnight Island"`, countdown subtitle, and `"Tap to explore"` button.

## G. Uncertainties Due to Frame-Only Source

1. Exact audio/soundtrack/SFX from both videos (not present in ZIP). Implemented synthesized gentle Web Audio ambient ocean waves, crackling campfire, lo-fi romantic chime pad, firework booms, balloon pop & UI chimes (all mutable!).
2. Exact inter-frame character facial blinks, hand-holding transition curves, and exact number of Polaroid stands around back edge (implemented 8 well-placed Polaroid stands matching visible avenue + perimeter locations).
3. Exact text on every star postcard beyond `gameplay_042` (`"You, stealing my fries"`). Other 4 captions are original warm romantic prompts.
