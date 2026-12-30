param(
    [string]$OutRoot = "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_7",
    [string]$Iter6Root = "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_6",
    [string]$Round = "r1"
)

. "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\tools\brave-gui-automation\BraveGui.ps1"

$win = Get-ExistingBraveWindow
Write-Host "Using existing Brave window HWND=$($win.Handle) PID=$($win.Pid) Title='$($win.Title)'"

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

function Save-DiffImage([string]$LeftPath, [string]$RightPath, [string]$OutPath) {
    $l = New-Object System.Drawing.Bitmap($LeftPath)
    $r = New-Object System.Drawing.Bitmap($RightPath)
    $w = [math]::Min($l.Width, $r.Width)
    $h = [math]::Min($l.Height, $r.Height)
    $tw = [int]($w / 2); $th = [int]($h / 2)
    $lb = New-Object System.Drawing.Bitmap($l, $tw, $th)
    $rb = New-Object System.Drawing.Bitmap($r, $tw, $th)
    $diff = New-Object System.Drawing.Bitmap($tw, $th)
    for ($x = 0; $x -lt $tw; $x += 2) {
        for ($y = 0; $y -lt $th; $y += 2) {
            $pl = $lb.GetPixel($x, $y); $pr = $rb.GetPixel($x, $y)
            $dr = [math]::Min(255, [math]::Abs($pl.R - $pr.R) * 2)
            $dg = [math]::Min(255, [math]::Abs($pl.G - $pr.G) * 2)
            $db = [math]::Min(255, [math]::Abs($pl.B - $pr.B) * 2)
            $c = [System.Drawing.Color]::FromArgb($dr, $dg, $db)
            $diff.SetPixel($x, $y, $c)
            if ($x+1 -lt $tw) { $diff.SetPixel($x+1, $y, $c) }
            if ($y+1 -lt $th) { $diff.SetPixel($x, $y+1, $c) }
            if ($x+1 -lt $tw -and $y+1 -lt $th) { $diff.SetPixel($x+1, $y+1, $c) }
        }
    }
    $diff.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $l.Dispose(); $r.Dispose(); $lb.Dispose(); $rb.Dispose(); $diff.Dispose()
}

# Preserve Iteration 6 original captures into Iteration 7 original folder for direct matching comparison
Copy-Item -Force "$Iter6Root\original\03_plaza_walk_vp.png" "$OutRoot\original\01_title_orig.png"
Copy-Item -Force "$Iter6Root\original\02_explore_r2_vp.png" "$OutRoot\original\02_explore_orig.png"

# Navigate active or new tab to local build (using existing Brave window only!)
Focus-BraveWindow $win
if ($win.Title -notmatch "Midnight Island|New Year Island|localhost") {
    Open-BraveTabAndNavigate $win "http://localhost:5194/?room=iter7-$Round" 7500
} else {
    [System.Windows.Forms.SendKeys]::SendWait("^l")
    Start-Sleep -Milliseconds 180
    [System.Windows.Forms.Clipboard]::SetText("http://localhost:5194/?room=iter7-$Round")
    [System.Windows.Forms.SendKeys]::SendWait("^v")
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds 7500
}

# 1. TITLE SCREEN (Aerial Island Hero + Blender GLBs + Selective Bloom + Sky Lanterns)
$tFull = "$OutRoot\local\01_title_$Round.png"
$tVp = "$OutRoot\local\01_title_${Round}_vp.png"
$tRes = Capture-BraveWindow $win $tFull
Write-Host "LOCAL TITLE ${Round}: AvgLuma=$($tRes.AvgLuma)"
Crop-Viewport $tFull $tVp

# 2. EXPLORE AVENUE (Click Play button dead-center ~0.880 -> skip intro -> settle behind 2026 Balloon Arch!)
Focus-BraveWindow $win
Start-Sleep -Milliseconds 350
Click-BraveRelative $win 0.50 0.878
Start-Sleep -Milliseconds 600
Click-BraveRelative $win 0.50 0.865
Start-Sleep -Milliseconds 1800
Click-BraveRelative $win 0.93 0.94
Start-Sleep -Milliseconds 3500
$eFull = "$OutRoot\local\02_explore_$Round.png"
$eVp = "$OutRoot\local\02_explore_${Round}_vp.png"
$eRes = Capture-BraveWindow $win $eFull
Write-Host "LOCAL EXPLORE ${Round}: AvgLuma=$($eRes.AvgLuma)"
Crop-Viewport $eFull $eVp

# 3. Also capture additional landmark angles by clicking Minimap dots!
# Click Pier landmark dot (top-right minimap center-top)
Focus-BraveWindow $win
Click-BraveRelative $win 0.955 0.125
Start-Sleep -Milliseconds 2500
$pierFull = "$OutRoot\local\03_pier_$Round.png"
Capture-BraveWindow $win $pierFull | Out-Null
Crop-Viewport $pierFull "$OutRoot\local\03_pier_${Round}_vp.png"

# Click Campfire landmark dot (right side of minimap)
Click-BraveRelative $win 0.972 0.165
Start-Sleep -Milliseconds 2500
$fireFull = "$OutRoot\local\04_campfire_$Round.png"
Capture-BraveWindow $win $fireFull | Out-Null
Crop-Viewport $fireFull "$OutRoot\local\04_campfire_${Round}_vp.png"

# Click Dance Floor landmark dot (left side of minimap)
Click-BraveRelative $win 0.938 0.160
Start-Sleep -Milliseconds 2500
$danceFull = "$OutRoot\local\05_dancefloor_$Round.png"
Capture-BraveWindow $win $danceFull | Out-Null
Crop-Viewport $danceFull "$OutRoot\local\05_dancefloor_${Round}_vp.png"

# 4. STITCH COMPARISONS & BEFORE-AFTER (Iter 6 R3 vs Iter 7!)
New-SideBySideImage "$OutRoot\original\01_title_orig.png" $tVp "$OutRoot\comparisons\01_title_compare_$Round.png" "ORIGINAL (alwaysyou.in)" "LOCAL ITER 7 $Round (Blender+Bloom)"
New-SideBySideImage "$OutRoot\original\02_explore_orig.png" $eVp "$OutRoot\comparisons\02_explore_compare_$Round.png" "ORIGINAL EXPLORE" "LOCAL ITER 7 $Round EXPLORE"
New-SideBySideImage "$Iter6Root\local\01_title_r3_vp.png" $tVp "$OutRoot\before-after\title_iter6_vs_iter7_$Round.png" "ITER 6 R3 (BEFORE)" "ITER 7 $Round (AFTER)"
New-SideBySideImage "$Iter6Root\local\02_explore_r3_vp.png" $eVp "$OutRoot\before-after\explore_iter6_vs_iter7_$Round.png" "ITER 6 R3 EXPLORE (BEFORE)" "ITER 7 $Round EXPLORE (AFTER)"
Save-DiffImage "$OutRoot\original\01_title_orig.png" $tVp "$OutRoot\comparisons\01_title_diff_$Round.png"

Write-Host "CAPTURE ITER 7 $Round COMPLETE!"
