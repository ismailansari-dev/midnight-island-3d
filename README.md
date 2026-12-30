# Our Midnight Island — 3D Multiplayer Social World

A cozy, interactive browser-based 3D multiplayer social world inspired by the provided reference frame pack (`social_world_reference_frame_pack-4.zip`). Built with **React + TypeScript + Vite + Three.js / React Three Fiber + Node.js WebSocket multiplayer**.

## Features Implemented

- **Complete Reconstructed Island World:** Organic grassy plateau sloping into a warm sandy beach, animated custom GLSL turquoise-to-indigo ocean with shoreline foam and moonlight shimmer, distant mountain archipelago twinkling with tiny shoreline lights, crescent moon & starfield.
- **Grand Clock Tower Landmark:** Tapered cream tower, teal plinth & gold trim, arched door, 4 animated clock faces, circular stone plaza with radial teal tiles, twin glowing Dance-in-the-Light rings, tall gold finial mast holding a spinning **Photo-Collage Disco Ball**.
- **Midnight 2027 Countdown & Finale:** `3 → 2 → 1` sparkling numerals → disco ball shatters into 20 Polaroid cards forming a **giant floating heart** → glowing `2027` + editable couple names in sparkler skywriting → heart/ring fireworks & sparkle snowfall!
- **All Visible Island Zones & Interactions:**
  - **2026 Balloon Arch** & **Polaroid Memory Avenue** (8 interactive stands w/ custom illustrated art + user photo upload)
  - **LED Dance Floor** (animated 7×7 glowing tiles, truss frame, disco lantern, bouncing DJ speakers)
  - **"You or me?" Couple Quiz Stage** (5 prompts, blue & pink podiums, marquee sign)
  - **Hot Air Balloon Ride** (soaring flight above Clock Tower & sea)
  - **Moonlit Rowboat Ride** (fairy-lit teal rowboat on the waves)
  - **Wooden Pier ("The Midnight Pier")** with lantern posts, ropes & end bench
  - **Chai Market Stall**, **2027 Photo Booth** (with live screenshot flash & PNG download!), **4 Pastel Beach Cottages**, **Beach Campfire** (flickering flame & log benches), **Sky-Writing Easel & Giant Yellow Pencil** (interactive canvas drawing!), **Lantern Launch Table**, **Wish Balloons** (poppable!), **Firework Rack**, and **5 Collectible Golden Stars** (Airmail Postcard popups!).
- **Articulated Chibi Couple Avatars (`Alex` & `Maya`):** Smooth animation blending (`idle`, `walk`, `run`, `jump`, `sit`, `dance`, `wave`, `hug`), floating name tags & speech bubbles, selectable avatar & editable names in Settings.
- **Full 3D Cinematic Reel (30.8 s):** Timeline-driven real-time 3D camera + VFX sequence recreating the reel flow.
- **Local Multiplayer + Live Chat:** Node.js WebSocket server (`server/index.mjs`, port `5195`, proxied via Vite `/ws`) synchronizing players across multiple browser tabs, animations, bubbles, chat, fireworks, lanterns, and countdown! Falls back gracefully to solo+companion mode offline.
- **LiveKit-Ready Voice Panel:** Honest standby status when LiveKit credentials are absent; includes local microphone level tester with recording strictly disabled.
- **Responsive Mobile Support:** Touch virtual joystick, drag camera orbit, pinch/wheel zoom, safe-area inset handling.

## Quick Start

```bash
# Terminal 1 — Multiplayer WebSocket Server (port 5195)
npm run server

# Terminal 2 — Vite Frontend Dev Server (port 5194)
npm run dev
```

Open **http://localhost:5194** in your browser (or open two tabs with `http://localhost:5194/?room=midnight-1` to test live multiplayer!).

## Documentation

- [docs/REFERENCE_ANALYSIS.md](docs/REFERENCE_ANALYSIS.md)
- [docs/REFERENCE_OBJECT_MAP.md](docs/REFERENCE_OBJECT_MAP.md)
- [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md)
- [docs/CINEMATIC_SCENE_BREAKDOWN.md](docs/CINEMATIC_SCENE_BREAKDOWN.md)
- [docs/ASSET_INVENTORY.md](docs/ASSET_INVENTORY.md)
- [docs/LOCAL_DEVELOPMENT.md](docs/LOCAL_DEVELOPMENT.md)
- [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md)
- [docs/VISUAL_QA_REPORT.md](docs/VISUAL_QA_REPORT.md)
