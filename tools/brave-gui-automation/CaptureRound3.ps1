param(
    [string]$OutRoot = "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_6"
)

. "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\tools\brave-gui-automation\BraveGui.ps1"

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

# Move forward 1 tab (to localhost:5194) & hard reload
Focus-BraveWindow $win
[System.Windows.Forms.SendKeys]::SendWait("^{TAB}")
Start-Sleep -Milliseconds 600
[System.Windows.Forms.SendKeys]::SendWait("^l")
Start-Sleep -Milliseconds 160
[System.Windows.Forms.Clipboard]::SetText("http://localhost:5194/?room=iter6-r3")
[System.Windows.Forms.SendKeys]::SendWait("^v")
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
Start-Sleep -Milliseconds 5000

$loc1 = "$OutRoot\local\01_title_r3.png"
$l1 = Capture-BraveWindow $win $loc1
Write-Host "LOCAL TITLE R3: AvgLuma=$($l1.AvgLuma)"
Crop-Viewport $loc1 "$OutRoot\local\01_title_r3_vp.png"

# Click golden Play button dead-center (0.50, 0.892)
Focus-BraveWindow $win
Click-BraveRelative $win 0.50 0.892
Start-Sleep -Milliseconds 2200
# Click Tap to skip (0.93, 0.94)
Click-BraveRelative $win 0.93 0.94
Start-Sleep -Milliseconds 2500
$loc2 = "$OutRoot\local\02_explore_r3.png"
$l2 = Capture-BraveWindow $win $loc2
Write-Host "LOCAL EXPLORE R3: AvgLuma=$($l2.AvgLuma)"
Crop-Viewport $loc2 "$OutRoot\local\02_explore_r3_vp.png"

# Stitch R3 Title comparison & R3 Explore comparison!
New-SideBySideImage "$OutRoot\original\01_title_vp.png" "$OutRoot\local\01_title_r3_vp.png" "$OutRoot\comparisons\01_title_compare_R3.png" "ORIGINAL (alwaysyou.in)" "LOCAL R3 (localhost:5194)"
New-SideBySideImage "$OutRoot\original\02_explore_r2_vp.png" "$OutRoot\local\02_explore_r3_vp.png" "$OutRoot\comparisons\02_explore_compare_R3.png" "ORIGINAL EXPLORE" "LOCAL R3 EXPLORE"
Write-Host "ROUND 3 COMPLETE!"
