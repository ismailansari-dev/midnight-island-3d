param(
    [string]$OutRoot = "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_7",
    [string]$Iter6Root = "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_6",
    [string]$Round = "r3"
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

function Go-LocalView([string]$Url, [string]$Name, [int]$WaitMs = 5200) {
    Focus-BraveWindow $win
    [System.Windows.Forms.SendKeys]::SendWait("^l")
    Start-Sleep -Milliseconds 180
    [System.Windows.Forms.Clipboard]::SetText($Url)
    [System.Windows.Forms.SendKeys]::SendWait("^v")
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds $WaitMs
    $full = "$OutRoot\local\${Name}_${Round}.png"
    $vp = "$OutRoot\local\${Name}_${Round}_vp.png"
    $res = Capture-BraveWindow $win $full
    Crop-Viewport $full $vp
    Write-Host "${Name} ${Round}: AvgLuma=$($res.AvgLuma)"
    return $vp
}

# Capture all 6 major world scenes inside the EXISTING Brave window (isolated room IDs per view so companion couple renders cleanly!)
$tVp = Go-LocalView "http://localhost:5194/?room=qa7-${Round}-title" "01_title" 6500
$eVp = Go-LocalView "http://localhost:5194/?room=qa7-${Round}-explore&view=explore" "02_explore" 4800
$pVp = Go-LocalView "http://localhost:5194/?room=qa7-${Round}-pier&view=pier" "03_pier" 4600
$cVp = Go-LocalView "http://localhost:5194/?room=qa7-${Round}-fire&view=campfire" "04_campfire" 4600
$dVp = Go-LocalView "http://localhost:5194/?room=qa7-${Round}-dance&view=dance" "05_dancefloor" 4600
$fVp = Go-LocalView "http://localhost:5194/?room=qa7-${Round}-count&view=countdown" "06_countdown" 4800

# Build side-by-side comparisons against original AlwaysYou + Before/After against Iteration 6 R3!
New-SideBySideImage "$OutRoot\original\01_title_orig.png" $tVp "$OutRoot\comparisons\01_title_compare_$Round.png" "ORIGINAL (alwaysyou.in)" "LOCAL ITER 7 $Round (Blender+Bloom)"
New-SideBySideImage "$OutRoot\original\02_explore_orig.png" $eVp "$OutRoot\comparisons\02_explore_compare_$Round.png" "ORIGINAL EXPLORE" "LOCAL ITER 7 $Round EXPLORE"
New-SideBySideImage "$Iter6Root\local\01_title_r3_vp.png" $tVp "$OutRoot\before-after\title_iter6_vs_iter7_$Round.png" "ITER 6 R3 (BEFORE)" "ITER 7 $Round (AFTER)"
New-SideBySideImage "$Iter6Root\local\02_explore_r3_vp.png" $eVp "$OutRoot\before-after\explore_iter6_vs_iter7_$Round.png" "ITER 6 R3 EXPLORE (BEFORE)" "ITER 7 $Round EXPLORE (AFTER)"

Write-Host "ALL 6 SCENES ITER 7 $Round CAPTURED!"
