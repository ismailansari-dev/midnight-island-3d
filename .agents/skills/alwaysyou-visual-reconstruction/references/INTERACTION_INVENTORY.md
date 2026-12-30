# Original AlwaysYou vs Local Midnight Island 3D — Interaction & Camera Inventory

- **Original reference:** `https://alwaysyou.in/world/new-year-demo`
- **Local recreation:** `http://localhost:5194/` (backend `ws://127.0.0.1:5195`)

## Camera Presets Recorded (`src/world/SceneRoot.tsx`)

| Scene / Mode | Local Query Shortcut | Camera Position `[x, y, z]` | Look Target `[x, y, z]` | Notes |
|---|---|---|---|---|
| **Title Aerial** | `/?room=qa` | `[sin(t*0.08)*2.2, 18.8, 42.5]` | `[0, 3.8, -0.8]` | Full island silhouette, both piers, Clock Tower spire, Disco Ball, ocean shimmer |
| **Intro Sweep** | Click `Play` | 3 beats (`Clock → Balloon → Fire`, 8.2s) | Landmark centers | Skippable via `Tap to skip` (`0.93, 0.94`) |
| **Explore Avenue** | `/?view=explore` | Third-person orbit (`zoom=6.4, pitch=0.21`) | Player `[ -0.46, 0.35+1.68, 18.8 ]` | Cleanly behind `2026` Balloon Arch framing Clock Tower & Polaroids |
| **Sunrise Pier Bench** | `/?view=pier` | `[1.5, 2.35, -35.2]` | `[1.5, 2.3, -15.5]` | Looking south across fairy-lit pier toward Clock Tower & Disco Ball |
| **Farewell Fire** | `/?view=campfire` | `[10.8, 2.2, 11.9]` | `[15.8, 1.0, 8.6]` | Oceanfront bonfire + sandy shadow fan + coastal cottage |
| **LED Dance Floor** | `/?view=dance` | Orbit `r=6.2, y=2.35` | `[-13.5, 1.35, 5.5]` | Animated 7×7 LED grid + truss + DJ speakers |
| **2027 Photo Booth** | `/?view=booth` | `[8.7, 2.1, -5.2]` | `[10.6, 1.6, -10.2]` | Twin balloon pillars + tripod camera flash |
| **Midnight Countdown** | `/?view=countdown` | `[0, 3.2, 13.6]` | `[0, 10.6, 0.5]` | 10s countdown → 20-Polaroid Heart + `2027` + couple names + fireworks |

## Complete Interactive Feature Matrix

| Interaction | Original AlwaysYou | Local Midnight Island 3D | Verification Mechanism |
|---|---|---|---|
| Title `Play` entry | Golden pill `(0.50, 0.86)` | Golden pill `(0.50, 0.88)` | `Invoke-BrowserWorkflow.ps1 -Action click` |
| Camera Orbit | Mouse drag across canvas | Pointer drag (`orbitCamera`) | `Invoke-BrowserWorkflow.ps1 -Action drag` |
| Camera Zoom | Mouse wheel | Wheel (`zoomCamera`) | `Invoke-BrowserWorkflow.ps1 -Action scroll` |
| Walk / Move | WASD / Arrows / Joystick | WASD / Arrows / Shift run / Touch joystick | `Invoke-BrowserWorkflow.ps1 -Action keyhold -Key W` |
| Polaroid Stands (10) | Side stands along avenue | 10 framed stands w/ modal & photo upload | Walk/teleport + click golden action button or `E` |
| Hot Air Balloon Ride | Soaring aerial ride | Elevated animated orbit ride | Action button near `[-15.5, -7.5]` |
| Teal Rowboat Ride | Fairy-lit boat cruise | Animated sea loop ride | Action button near `[-13.5, 18.8]` |
| `You or me?` Quiz | Couple stage + cards | 5-question quiz stage w/ votes | Action button near `[-7.8, -9.5]` |
| Chai Corner | Tea stall interaction | Chat bubble + heart burst + subtitle | Action button near `[4.5, -13.2]` |
| `2027` Photo Booth | Polaroid flash capture | Flash + canvas snapshot PNG download | Action button near `[10.6, -9.8]` |
| Farewell Fire Ritual | Sit + burn worries | Sit + `Burn what hurt` ember modal | Action button near `[16.0, 8.5]` |
| Sky-Writing Desk | Draw in night sky | `SkyWritePad` + 3D glowing comet trail | Action button near `[11.8, 3.0]` |
| Lantern Launch Table | Wish + release lantern | `Our promise for 2027` modal + rising GLB lantern | Action button near `[16.2, -1.8]` |
| Wish Balloons | Pop floating balloons | Pop 6 balloons w/ hearts + auto-reset | Action button near `[6.8, 12.2]` |
| Sunrise Pier Bench & Letter | Bench + love letter | Bench camera + editable Pier Letter modal | Action button near `[1.5, -30.5]` |
| Plaza Dance Rings | Twin glowing rings | Merging blue/pink pillars + hug finale | Action button near `[0, 5.5]` |
| Midnight Countdown | 10s → heart → 2027 → message | 10s → 20-Polaroid Heart → `2027` → `First Message of 2027` | Action button near `[0, 4.0]` or `?view=countdown` |
| Multiplayer Sync | Multi-session rooms | Node.js WS (`ws://127.0.0.1:5195`), 2–5 tabs verified | Automated WS E2E + Brave multi-tab badge |
| LiveKit Voice Chat | Remote audio room | Honest standby UI + local mic meter (no recording) | External LiveKit creds required |
