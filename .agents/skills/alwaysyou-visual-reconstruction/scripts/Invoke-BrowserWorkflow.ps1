<#
.SYNOPSIS
Reusable CLI browser interaction workflow for AlwaysYou vs Midnight Island 3D
using ONLY the user's already-open Brave Browser window (no CDP, no restart, no extra browser).

.EXAMPLE
  .\Invoke-BrowserWorkflow.ps1 -Action info
  .\Invoke-BrowserWorkflow.ps1 -Action navigate -Url "http://localhost:5194/" -WaitMs 5000
  .\Invoke-BrowserWorkflow.ps1 -Action click -X 0.50 -Y 0.88 -OutPath .\shot.png
  .\Invoke-BrowserWorkflow.ps1 -Action hover -X 0.50 -Y 0.50
  .\Invoke-BrowserWorkflow.ps1 -Action scroll -X 0.50 -Y 0.50 -Delta -240 -Ticks 4
  .\Invoke-BrowserWorkflow.ps1 -Action drag -X 0.50 -Y 0.50 -ToX 0.36 -ToY 0.45
  .\Invoke-BrowserWorkflow.ps1 -Action keyhold -Key W -DurationMs 900
  .\Invoke-BrowserWorkflow.ps1 -Action devtools-console -OutPath .\console.png
#>
param(
    [Parameter(Mandatory=$true)]
    [ValidateSet('info','navigate','new-tab','click','hover','scroll','drag','keyhold','capture','devtools-console','devtools-network','compare')]
    [string]$Action,
    [string]$Url = "",
    [double]$X = 0.5,
    [double]$Y = 0.5,
    [double]$ToX = 0.4,
    [double]$ToY = 0.5,
    [int]$Delta = -240,
    [int]$Ticks = 3,
    [string]$Key = "W",
    [int]$DurationMs = 700,
    [int]$WaitMs = 4500,
    [string]$OutPath = "",
    [string]$LeftPath = "",
    [string]$RightPath = "",
    [string]$LeftLabel = "ORIGINAL",
    [string]$RightLabel = "LOCAL"
)

. (Join-Path $PSScriptRoot "BraveGui.ps1")

$win = Get-ExistingBraveWindow
$result = [ordered]@{
    action = $Action
    hwnd   = "$($win.Handle)"
    pid    = $win.Pid
    title  = $win.Title
    width  = $win.Width
    height = $win.Height
}

switch ($Action) {
    'info' {
        $result.status = 'ok'
    }
    'navigate' {
        if (-not $Url) { throw "-Url required for navigate" }
        Navigate-BraveActiveTab $win $Url $WaitMs
        $result.url = $Url
        $result.status = 'ok'
    }
    'new-tab' {
        if (-not $Url) { throw "-Url required for new-tab" }
        Open-BraveTabAndNavigate $win $Url $WaitMs
        $result.url = $Url
        $result.status = 'ok'
    }
    'click' {
        Focus-BraveWindow $win
        $pt = Click-BraveRelative $win $X $Y
        $result.screenX = $pt.X; $result.screenY = $pt.Y; $result.status = 'ok'
    }
    'hover' {
        Focus-BraveWindow $win
        $pt = Move-BraveRelative $win $X $Y
        $result.screenX = $pt.X; $result.screenY = $pt.Y; $result.status = 'ok'
    }
    'scroll' {
        Focus-BraveWindow $win
        Scroll-BraveRelative $win $X $Y $Delta $Ticks
        $result.delta = $Delta; $result.ticks = $Ticks; $result.status = 'ok'
    }
    'drag' {
        Focus-BraveWindow $win
        Drag-BraveRelative $win $X $Y $ToX $ToY 14
        $result.from = @($X, $Y); $result.to = @($ToX, $ToY); $result.status = 'ok'
    }
    'keyhold' {
        Focus-BraveWindow $win
        $vkMap = @{ 'W'=0x57; 'A'=0x41; 'S'=0x53; 'D'=0x44; 'E'=0x45; 'SPACE'=0x20; 'SHIFT'=0x10; 'UP'=0x26; 'DOWN'=0x28; 'LEFT'=0x25; 'RIGHT'=0x27 }
        $k = $Key.ToUpper()
        if (-not $vkMap.ContainsKey($k)) { throw "Unsupported key '$Key'" }
        Hold-BraveKey $vkMap[$k] $DurationMs
        $result.key = $k; $result.durationMs = $DurationMs; $result.status = 'ok'
    }
    'capture' {
        if (-not $OutPath) { throw "-OutPath required for capture" }
        $cap = Capture-BraveWindow $win $OutPath
        $result.capture = $cap; $result.status = 'ok'
    }
    'devtools-console' {
        if (-not $OutPath) { throw "-OutPath required for devtools-console" }
        $cap = Capture-BraveDevToolsPanel $win $OutPath 'console'
        $result.capture = $cap; $result.status = 'ok'
    }
    'devtools-network' {
        if (-not $OutPath) { throw "-OutPath required for devtools-network" }
        $cap = Capture-BraveDevToolsPanel $win $OutPath 'network'
        $result.capture = $cap; $result.status = 'ok'
    }
    'compare' {
        if (-not $LeftPath -or -not $RightPath -or -not $OutPath) {
            throw "-LeftPath, -RightPath, and -OutPath required for compare"
        }
        New-SideBySideImage $LeftPath $RightPath $OutPath $LeftLabel $RightLabel
        $diffOut = [System.IO.Path]::ChangeExtension($OutPath, ".diff.png")
        $meanDiff = Save-DiffOverlayImage $LeftPath $RightPath $diffOut
        $result.comparison = $OutPath
        $result.diffOverlay = $diffOut
        $result.meanPixelDiff = $meanDiff
        $result.status = 'ok'
    }
}

if ($OutPath -and $Action -in @('click','hover','scroll','drag','keyhold','navigate','new-tab')) {
    Start-Sleep -Milliseconds 650
    $cap = Capture-BraveWindow $win $OutPath
    $result.capture = $cap
}

$result | ConvertTo-Json -Depth 4
