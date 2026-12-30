param(
    [string]$OutRoot = "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_6"
)

. "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\tools\brave-gui-automation\BraveGui.ps1"

# Save BEFORE screenshot
if (Test-Path "$OutRoot\local\01_title_vp.png") {
    Copy-Item "$OutRoot\local\01_title_vp.png" "$OutRoot\before-after\local_title_BEFORE.png" -Force
}

$win = Get-ExistingBraveWindow
Write-Host "Using existing Brave window HWND=$($win.Handle) PID=$($win.Pid)"

function Crop-Viewport([string]$Src, [string]$Dst, [int]$TopCrop = 128) {
    $img = [System.Drawing.Image]::FromFile($Src)
    $h = $img.Height - $TopCrop
    $rect = New-Object System.Drawing.Rectangle(0, $TopCrop, $img.Width, $h)
    $bmp = New-Object System.Drawing.Bitmap($img.Width, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.DrawImage($img, (New-Object System.Drawing.Rectangle(0, 0, $img.Width, $h)), $rect, [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose(); $img.Dispose()
    $bmp.Save($Dst, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

# Switch to our existing localhost:5194 tab (just opened previously!) via reload
Focus-BraveWindow $win
[System.Windows.Forms.SendKeys]::SendWait("^l")
Start-Sleep -Milliseconds 180
[System.Windows.Forms.Clipboard]::SetText("http://localhost:5194/?room=iter6-qa")
[System.Windows.Forms.SendKeys]::SendWait("^v")
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Start-Sleep -Milliseconds 5000

$loc1 = "$OutRoot\local\01_title_r2.png"
$l1 = Capture-BraveWindow $win $loc1
Write-Host "LOCAL TITLE R2: AvgLuma=$($l1.AvgLuma)"
Crop-Viewport $loc1 "$OutRoot\local\01_title_r2_vp.png"
Copy-Item "$OutRoot\local\01_title_r2_vp.png" "$OutRoot\before-after\local_title_AFTER.png" -Force

# Click Play on LOCAL (lower center)
Focus-BraveWindow $win
Click-BraveRelative $win 0.50 0.855
Start-Sleep -Milliseconds 2500
Click-BraveRelative $win 0.93 0.92
Start-Sleep -Milliseconds 2500
$loc2 = "$OutRoot\local\02_explore_r2.png"
$l2 = Capture-BraveWindow $win $loc2
Write-Host "LOCAL EXPLORE R2: AvgLuma=$($l2.AvgLuma)"
Crop-Viewport $loc2 "$OutRoot\local\02_explore_r2_vp.png"

# Switch back 1 tab (Ctrl+Shift+Tab) to the already-open AlwaysYou demo tab & click Play at exact 0.50, 0.86!
Focus-BraveWindow $win
[System.Windows.Forms.SendKeys]::SendWait("^+{TAB}")
Start-Sleep -Milliseconds 800
Click-BraveRelative $win 0.50 0.86
Start-Sleep -Milliseconds 3200
# Click Tap to skip if shown
Click-BraveRelative $win 0.93 0.92
Start-Sleep -Milliseconds 5000
$orig2 = "$OutRoot\original\02_explore_r2.png"
$r2 = Capture-BraveWindow $win $orig2
Write-Host "ORIGINAL EXPLORE R2: AvgLuma=$($r2.AvgLuma)"
Crop-Viewport $orig2 "$OutRoot\original\02_explore_r2_vp.png"

# Stitch side-by-side Title R2, Explore R2, and Before/After!
New-SideBySideImage "$OutRoot\original\01_title_vp.png" "$OutRoot\local\01_title_r2_vp.png" "$OutRoot\comparisons\01_title_compare_R2.png" "ORIGINAL (alwaysyou.in)" "LOCAL R2 (localhost:5194)"
New-SideBySideImage "$OutRoot\original\02_explore_r2_vp.png" "$OutRoot\local\02_explore_r2_vp.png" "$OutRoot\comparisons\02_explore_compare_R2.png" "ORIGINAL EXPLORE" "LOCAL R2 EXPLORE"
if (Test-Path "$OutRoot\before-after\local_title_BEFORE.png") {
    New-SideBySideImage "$OutRoot\before-after\local_title_BEFORE.png" "$OutRoot\before-after\local_title_AFTER.png" "$OutRoot\before-after\title_BEFORE_vs_AFTER.png" "LOCAL BEFORE" "LOCAL AFTER (R2)"
}
Write-Host "ROUND 2 CAPTURES & COMPARISONS COMPLETE!"
