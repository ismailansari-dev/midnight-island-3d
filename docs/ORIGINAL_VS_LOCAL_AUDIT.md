# Original vs. Local Audit

| Area | Original Experience | Local Status After Reset | Remaining Gap |
|---|---|---|---|
| **Polaroid Frame Count** | Up to 10 photo frames along path & island | **10 stands** implemented (`mem_1`–`mem_10`) w/ custom upload | 5 painterly generated artworks, 5 Canvas2D fallbacks (image API 503) |
| **Bonfire Burn Ritual** | *"Burn what hurt — Write it down, let the bonfire have it"* | **Implemented** (`campfire_burn` interactable + `BurnHurtModal` + embers/lantern) | Could add animated floating parchment sheet mesh burning into ash |
| **Midnight Countdown Length** | Full **10 seconds** (`10 → 1 → fireworks`) | **Upgraded to full 10 seconds** (`ClockTower.tsx` + `Effects.tsx`) | Verified in code/build; live pixel check pending in existing Brave |
| **First Message of the Year** | Opens automatically at midnight under fireworks | **Implemented** (`midnightMessageOpen` triggers at `16.5s` after names appear; editable in Settings) | Verified in code/build |
| **Editable Pier Letter** | Couple letter waiting at end of Sunrise Pier | **Implemented** (editable right in Settings) | Verified in code/build |
| **Mobile Landscape Hint** | *"turn it sideways for the best view"* | **Implemented** (subtle portrait-only `.rotate-hint`) | Verified in CSS |
| **3D Asset Fidelity** | Stylized sculpted web 3D world | Major procedural rebuild complete (FBM ocean, rolling coastal mountains, wispy clouds, curved V-folded palms, catenary wires & pennants, spiral arch, stucco/mullioned cottages & tower, sculpted chibi avatars) | Ultra-fine sculpted organic hair/cloth requires custom Blender `.glb` exports |
| **Live Same-Window Brave Comparison** | Both tabs side-by-side inside `PID 24932` | **BLOCKED** — existing Brave exposes no CDP port (`9222/9223/9229`) | Requires user to inspect both tabs in their open Brave window |
