# Repeatable Visual Correction Loop

Use this exact cycle on every visual reconstruction round. Never stop at a passing build — always compare real rendered pixels from the **existing Brave Browser window**.

1. **Check Brave Window Handle (no spawn, no restart):**
   ```powershell
   powershell -ExecutionPolicy Bypass -File ".agents\skills\alwaysyou-visual-reconstruction\scripts\Invoke-BrowserWorkflow.ps1" -Action info
   ```
2. **Capture Original & Local Scenes + Diff Metrics:**
   ```powershell
   powershell -ExecutionPolicy Bypass -File ".agents\skills\alwaysyou-visual-reconstruction\scripts\Compare-OriginalVsLocal.ps1" -Tag "roundN"
   ```
   Outputs saved to `docs/visual-qa/skill-runs/latest/` (`local/`, `comparisons/`, `metrics_roundN.json`, DevTools Console capture).
3. **Inspect Side-by-Side Images Directly:**
   Open `comparisons/title_compare_roundN.png` and `comparisons/explore_compare_roundN.png` using `read_file`. Check:
   - Lighting mood & contrast (shadows vs selective HDR bloom)
   - Geometry silhouettes (Blender GLBs: tower, cottages, palms, lanterns)
   - Framing, avatar grounding, ocean shaders, horizon haze, sky color
   - DevTools console capture for JS/WebGL/network errors
4. **Test Live Controls:**
   - Hover (`-Action hover`)
   - Click (`-Action click -X 0.50 -Y 0.88`)
   - Orbit drag (`-Action drag -X 0.50 -Y 0.50 -ToX 0.36 -ToY 0.46`)
   - Zoom wheel (`-Action scroll -X 0.50 -Y 0.50 -Delta -240 -Ticks 3`)
   - Movement hold (`-Action keyhold -Key W -DurationMs 900`)
5. **Fix the Biggest Visual Defect First:**
   Edit source code or regenerate Blender 5.3 GLBs (`tools/blender/build_assets.py`), prioritizing silhouette/lighting/grounding bugs over tiny tweaks.
6. **Rebuild & Re-Capture:**
   Run `npm run build`, re-run Step 2 with incremented `-Tag`, and verify pixel improvement visually.
7. **Report Honestly:**
   Never fabricate similarity scores or claim DOM/CDP control when using Win32 GUI automation. Keep third-party reference captures (`original/`, `comparisons/`) inside `.gitignore`.
