---
name: alwaysyou-visual-reconstruction
description: >-
  Reusable existing-Brave browser interaction and visual reconstruction workflow for comparing
  AlwaysYou New Year Island (https://alwaysyou.in/world/new-year-demo) against the local 3D app
  (http://localhost:5194/). Use when asked to navigate, click, hover, scroll, drag-orbit, capture
  rendered WebGL screenshots, inspect DevTools Console/Network panels, build side-by-side visual
  comparisons, or run iterative visual fidelity fixes without restarting Brave or opening another browser.
---

# AlwaysYou Visual Reconstruction

Automates visual comparison, live 3D interaction testing, and iterative polish **strictly inside the user's already-open Brave Browser window** (never spawns a second Brave process, Chrome, Chromium, or temporary profile).

## Rules
- **Reuse the existing Brave HWND** via Win32 (`scripts/BraveGui.ps1`). Never restart Brave or modify cookies/profiles.
- **Playwright MCP status:** Read [references/PLAYWRIGHT_MCP_ASSESSMENT.md](./references/PLAYWRIGHT_MCP_ASSESSMENT.md) before assuming CDP exists — the running Brave session has no `--remote-debugging-port`.
- **Keep third-party captures local:** Never commit `original/`, `comparisons/`, or real-person imagery to a public repo.
- **Report honestly:** Verify actual rendered pixels and report which controls were tested.

## Bundled Scripts
- [scripts/BraveGui.ps1](./scripts/BraveGui.ps1) — Reusable Win32 automation library (`EnumWindows`, `PrintWindow(PW_RENDERFULLCONTENT)`, `Click`, `Move/Hover`, `Drag`, `Wheel Scroll`, `Key Hold`, `DevTools capture`, `Side-by-Side`, `Diff Overlay`).
- [scripts/Invoke-BrowserWorkflow.ps1](./scripts/Invoke-BrowserWorkflow.ps1) — Single-command CLI for `info`, `navigate`, `new-tab`, `click`, `hover`, `scroll`, `drag`, `keyhold`, `capture`, `devtools-console`, `devtools-network`, and `compare`.
- [scripts/Compare-OriginalVsLocal.ps1](./scripts/Compare-OriginalVsLocal.ps1) — Captures local Title & Explore views, crops viewports, stitches side-by-side comparisons + diff overlays, checks DevTools Console, and saves `metrics_<tag>.json`.

## References
- [references/PLAYWRIGHT_MCP_ASSESSMENT.md](./references/PLAYWRIGHT_MCP_ASSESSMENT.md) — Exact `@playwright/mcp` (`0.0.88`) feasibility vs running Brave `PID=24932`.
- [references/INTERACTION_INVENTORY.md](./references/INTERACTION_INVENTORY.md) — Complete AlwaysYou vs local camera positions, controls, and interactive features.
- [references/VISUAL_CORRECTION_LOOP.md](./references/VISUAL_CORRECTION_LOOP.md) — Repeatable capture → compare → fix → rebuild → verify loop.

## Quick Execution Workflow
1. Verify existing Brave window:
   ```powershell
   powershell -ExecutionPolicy Bypass -File ".agents\skills\alwaysyou-visual-reconstruction\scripts\Invoke-BrowserWorkflow.ps1" -Action info
   ```
2. Run comparison capture & DevTools console snapshot:
   ```powershell
   powershell -ExecutionPolicy Bypass -File ".agents\skills\alwaysyou-visual-reconstruction\scripts\Compare-OriginalVsLocal.ps1" -Tag "r1"
   ```
3. Exercise live 3D controls (example Explore view):
   ```powershell
   $s = ".agents\skills\alwaysyou-visual-reconstruction\scripts\Invoke-BrowserWorkflow.ps1"
   powershell -ExecutionPolicy Bypass -File $s -Action hover -X 0.50 -Y 0.50
   powershell -ExecutionPolicy Bypass -File $s -Action drag -X 0.50 -Y 0.50 -ToX 0.36 -ToY 0.48 -OutPath ".\docs\visual-qa\skill-runs\latest\drag.png"
   powershell -ExecutionPolicy Bypass -File $s -Action scroll -X 0.50 -Y 0.50 -Delta -240 -Ticks 3 -OutPath ".\docs\visual-qa\skill-runs\latest\scroll.png"
   powershell -ExecutionPolicy Bypass -File $s -Action keyhold -Key W -DurationMs 900 -OutPath ".\docs\visual-qa\skill-runs\latest\walk.png"
   ```
4. Inspect generated screenshots directly, fix the largest visual mismatch in `src/` or `tools/blender/build_assets.py`, run `npm run build`, and re-run Step 2 until verified.
