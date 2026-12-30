param(
    [string]$OutRoot = "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_6"
)

. "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\tools\brave-gui-automation\BraveGui.ps1"

$win = Get-ExistingBraveWindow
Write-Host "Using existing Brave window HWND=$($win.Handle) PID=$($win.Pid) (${($win.Width)}x${($win.Height)})"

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

# 1. Open ORIGINAL website in a new tab of the EXISTING Brave window
Write-Host "Opening https://alwaysyou.in/world/new-year-demo in existing Brave..."
Open-BraveTabAndNavigate $win "https://alwaysyou.in/world/new-year-demo" 11000
$orig1 = "$OutRoot\original\01_title.png"
$r1 = Capture-BraveWindow $win $orig1
Write-Host "ORIGINAL TITLE: AvgLuma=$($r1.AvgLuma)"
Crop-Viewport $orig1 "$OutRoot\original\01_title_vp.png"

# Click Play on original site (lower-center golden button)
Focus-BraveWindow $win
Click-BraveRelative $win 0.50 0.78
Start-Sleep -Milliseconds 12000
# Try Tap to skip just in case intro is running
Click-BraveRelative $win 0.93 0.92
Start-Sleep -Milliseconds 3000
$orig2 = "$OutRoot\original\02_explore_spawn.png"
$r2 = Capture-BraveWindow $win $orig2
Write-Host "ORIGINAL EXPLORE: AvgLuma=$($r2.AvgLuma)"
Crop-Viewport $orig2 "$OutRoot\original\02_explore_spawn_vp.png"

# Also walk forward slightly ('W' held via SendKeys pulses) to inspect avenue & plaza close-up
Focus-BraveWindow $win
1..8 | ForEach-Object { [System.Windows.Forms.SendKeys]::SendWait("w"); Start-Sleep -Milliseconds 120 }
Start-Sleep -Milliseconds 1500
$orig3 = "$OutRoot\original\03_plaza_walk.png"
$r3 = Capture-BraveWindow $win $orig3
Write-Host "ORIGINAL PLAZA: AvgLuma=$($r3.AvgLuma)"
Crop-Viewport $orig3 "$OutRoot\original\03_plaza_walk_vp.png"

# 2. Open LOCAL application in a new tab of the SAME existing Brave window
Write-Host "Opening http://localhost:5194/ in existing Brave..."
Open-BraveTabAndNavigate $win "http://localhost:5194/" 6000
$loc1 = "$OutRoot\local\01_title.png"
$l1 = Capture-BraveWindow $win $loc1
Write-Host "LOCAL TITLE: AvgLuma=$($l1.AvgLuma)"
Crop-Viewport $loc1 "$OutRoot\local\01_title_vp.png"

# Click Play on local app
Focus-BraveWindow $win
Click-BraveRelative $win 0.43 0.60
Start-Sleep -Milliseconds 2500
# Skip intro
Click-BraveRelative $win 0.93 0.92
Start-Sleep -Milliseconds 3000
$loc2 = "$OutRoot\local\02_explore_spawn.png"
$l2 = Capture-BraveWindow $win $loc2
Write-Host "LOCAL EXPLORE: AvgLuma=$($l2.AvgLuma)"
Crop-Viewport $loc2 "$OutRoot\local\02_explore_spawn_vp.png"

# Build TRUE side-by-side comparisons
New-SideBySideImage "$OutRoot\original\01_title_vp.png" "$OutRoot\local\01_title_vp.png" "$OutRoot\comparisons\01_title_compare.png" "ORIGINAL (alwaysyou.in)" "LOCAL (localhost:5194)"
New-SideBySideImage "$OutRoot\original\02_explore_spawn_vp.png" "$OutRoot\local\02_explore_spawn_vp.png" "$OutRoot\comparisons\02_explore_compare.png" "ORIGINAL (alwaysyou.in)" "LOCAL (localhost:5194)"
Write-Host "DONE! Side-by-side comparisons saved."
