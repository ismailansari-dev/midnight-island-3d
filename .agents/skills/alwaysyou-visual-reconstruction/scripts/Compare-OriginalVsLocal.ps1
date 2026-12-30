<#
.SYNOPSIS
End-to-end repeatable comparison workflow between original AlwaysYou and local Midnight Island 3D
inside the user's EXISTING running Brave window (never spawns a second browser).
#>
param(
    [string]$OutRoot = "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\skill-runs\latest",
    [string]$OriginalUrl = "https://alwaysyou.in/world/new-year-demo",
    [string]$LocalBaseUrl = "http://localhost:5194",
    [string]$Tag = "run1"
)

. (Join-Path $PSScriptRoot "BraveGui.ps1")

New-Item -ItemType Directory -Force -Path "$OutRoot\original","$OutRoot\local","$OutRoot\comparisons" | Out-Null
$win = Get-ExistingBraveWindow
$metrics = [ordered]@{
    timestamp = (Get-Date).ToString("o")
    hwnd      = "$($win.Handle)"
    pid       = $win.Pid
    window    = "$($win.Width)x$($win.Height)"
    tag       = $Tag
    scenes    = @()
}

# Local scene checks (title + explore + interactive camera orbit/zoom test)
$scenes = @(
    @{ name = "title";   url = "$LocalBaseUrl/?room=skill-$Tag-t"; wait = 5500 },
    @{ name = "explore"; url = "$LocalBaseUrl/?room=skill-$Tag-e&view=explore"; wait = 4500 }
)

foreach ($s in $scenes) {
    Navigate-BraveActiveTab $win $s.url $s.wait
    $raw = "$OutRoot\local\$($s.name)_$Tag.png"
    $vp  = "$OutRoot\local\$($s.name)_${Tag}_vp.png"
    $cap = Capture-BraveWindow $win $raw
    Crop-ViewportImage $raw $vp 128

    $entry = [ordered]@{
        scene = $s.name
        localAvgLuma = $cap.AvgLuma
        localPath = $vp
    }

    $origCandidate = "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d\docs\visual-qa\ITERATION_7\original\$(if ($s.name -eq 'title') {'01_title_orig.png'} else {'02_explore_orig.png'})"
    if (Test-Path $origCandidate) {
        $cmp = "$OutRoot\comparisons\$($s.name)_compare_$Tag.png"
        $dif = "$OutRoot\comparisons\$($s.name)_diff_$Tag.png"
        New-SideBySideImage $origCandidate $vp $cmp "ORIGINAL (alwaysyou.in)" "LOCAL ($Tag)"
        $mad = Save-DiffOverlayImage $origCandidate $vp $dif
        $entry.comparisonPath = $cmp
        $entry.diffPath = $dif
        $entry.meanAbsPixelDiff = $mad
    }
    $metrics.scenes += $entry
}

# Capture DevTools Console health check visually without leaving DevTools open
$consoleShot = "$OutRoot\local\devtools_console_$Tag.png"
$cRes = Capture-BraveDevToolsPanel $win $consoleShot 'console'
$metrics.devtoolsConsoleShot = $cRes.Path

$metricsPath = "$OutRoot\metrics_$Tag.json"
$metrics | ConvertTo-Json -Depth 5 | Set-Content -Path $metricsPath -Encoding UTF8
Write-Output ($metrics | ConvertTo-Json -Depth 5)
