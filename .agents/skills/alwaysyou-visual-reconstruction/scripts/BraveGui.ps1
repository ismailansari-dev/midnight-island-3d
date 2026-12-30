# Reusable Win32 GUI Automation Library for Existing Running Brave Browser Window
# Preserves all working Iteration 6/7 functions and adds hover, drag, wheel scroll, key hold,
# viewport cropping, diff overlays, and DevTools Console/Network screenshot inspection.
# NEVER launches another Brave process, Chrome, Chromium, or modifies profiles/cookies.

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$win32Code = @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class BraveWin32 {
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern int GetWindowTextLength(IntPtr hWnd);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdcBlt, uint nFlags);
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
    [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, int dx, int dy, int dwData, UIntPtr dwExtraInfo);
    [DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();

    public const uint MOUSEEVENTF_LEFTDOWN = 0x0002;
    public const uint MOUSEEVENTF_LEFTUP   = 0x0004;
    public const uint MOUSEEVENTF_WHEEL    = 0x0800;
    public const uint KEYEVENTF_KEYUP      = 0x0002;
    public const int SW_RESTORE = 9;
    public const int SW_SHOW    = 5;
    public const uint PW_RENDERFULLCONTENT = 0x00000002;

    [StructLayout(LayoutKind.Sequential)]
    public struct RECT {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }

    public class WindowInfo {
        public IntPtr Handle;
        public uint Pid;
        public string Title;
        public string ClassName;
        public int Width;
        public int Height;
        public int Left;
        public int Top;
    }

    public static List<WindowInfo> FindByPids(HashSet<uint> pids) {
        var results = new List<WindowInfo>();
        EnumWindows((hWnd, lParam) => {
            if (!IsWindowVisible(hWnd)) return true;
            uint pid;
            GetWindowThreadProcessId(hWnd, out pid);
            if (!pids.Contains(pid)) return true;
            var cls = new StringBuilder(256);
            GetClassName(hWnd, cls, cls.Capacity);
            int len = GetWindowTextLength(hWnd);
            var title = new StringBuilder(Math.Max(1, len + 1));
            GetWindowText(hWnd, title, title.Capacity);
            RECT r;
            GetWindowRect(hWnd, out r);
            int w = r.Right - r.Left;
            int h = r.Bottom - r.Top;
            if (w > 200 && h > 150) {
                results.Add(new WindowInfo {
                    Handle = hWnd, Pid = pid,
                    Title = title.ToString(),
                    ClassName = cls.ToString(),
                    Left = r.Left, Top = r.Top, Width = w, Height = h
                });
            }
            return true;
        }, IntPtr.Zero);
        return results;
    }
}
"@

if (-not ("BraveWin32" -as [type])) {
    Add-Type -TypeDefinition $win32Code -Language CSharp
}
[BraveWin32]::SetProcessDPIAware() | Out-Null

function Get-ExistingBraveWindow {
    $pids = New-Object 'System.Collections.Generic.HashSet[uint32]'
    Get-Process -Name "brave" -ErrorAction SilentlyContinue | ForEach-Object { [void]$pids.Add([uint32]$_.Id) }
    if ($pids.Count -eq 0) {
        throw "No running brave.exe process found. Start Brave normally; this skill never launches a separate browser."
    }
    $wins = [BraveWin32]::FindByPids($pids)
    $preferred = $wins | Where-Object { $_.ClassName -eq "Chrome_WidgetWin_1" } | Sort-Object -Property { $_.Width * $_.Height } -Descending | Select-Object -First 1
    if (-not $preferred) { $preferred = $wins | Sort-Object -Property { $_.Width * $_.Height } -Descending | Select-Object -First 1 }
    if (-not $preferred) {
        throw "Running brave.exe processes exist ($($pids.Count)), but no visible desktop HWND was enumerated."
    }
    return $preferred
}

function Focus-BraveWindow($win) {
    if ([BraveWin32]::IsIconic($win.Handle)) {
        [BraveWin32]::ShowWindow($win.Handle, [BraveWin32]::SW_RESTORE) | Out-Null
        Start-Sleep -Milliseconds 350
    } else {
        [BraveWin32]::ShowWindow($win.Handle, [BraveWin32]::SW_SHOW) | Out-Null
    }
    [BraveWin32]::BringWindowToTop($win.Handle) | Out-Null
    [BraveWin32]::SetForegroundWindow($win.Handle) | Out-Null
    Start-Sleep -Milliseconds 300
}

function Get-BraveRect($win) {
    $r = New-Object BraveWin32+RECT
    [BraveWin32]::GetWindowRect($win.Handle, [ref]$r) | Out-Null
    return $r
}

function Capture-BraveWindow($win, [string]$OutPath) {
    $r = Get-BraveRect $win
    $w = $r.Right - $r.Left
    $h = $r.Bottom - $r.Top
    if ($w -le 10 -or $h -le 10) { throw "Invalid window rect: ${w}x${h}" }

    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $hdc = $g.GetHdc()
    $pwOk = [BraveWin32]::PrintWindow($win.Handle, $hdc, [BraveWin32]::PW_RENDERFULLCONTENT)
    $g.ReleaseHdc($hdc)

    $nonBlack = 0
    for ($sx = 1; $sx -le 5; $sx++) {
        for ($sy = 1; $sy -le 5; $sy++) {
            $px = $bmp.GetPixel([int]($w * $sx / 6), [int]($h * $sy / 6))
            if (($px.R + $px.G + $px.B) -gt 24) { $nonBlack++ }
        }
    }
    if (-not $pwOk -or $nonBlack -lt 2) {
        $g.CopyFromScreen($r.Left, $r.Top, 0, 0, (New-Object System.Drawing.Size($w, $h)))
    }
    $g.Dispose()

    $dir = Split-Path -Parent $OutPath
    if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $sum = 0.0; $cnt = 0
    for ($sx = 1; $sx -le 8; $sx++) {
        for ($sy = 1; $sy -le 8; $sy++) {
            $px = $bmp.GetPixel([int]($w * $sx / 9), [int]($h * $sy / 9))
            $sum += ($px.R + $px.G + $px.B) / 3.0
            $cnt++
        }
    }
    $bmp.Dispose()
    return [pscustomobject]@{
        Path = $OutPath
        Width = $w
        Height = $h
        PrintWindow = $pwOk
        AvgLuma = [math]::Round($sum / $cnt, 1)
    }
}

function Move-BraveRelative($win, [double]$Rx, [double]$Ry) {
    $r = Get-BraveRect $win
    $x = [int]($r.Left + ($r.Right - $r.Left) * $Rx)
    $y = [int]($r.Top + ($r.Bottom - $r.Top) * $Ry)
    [BraveWin32]::SetCursorPos($x, $y) | Out-Null
    Start-Sleep -Milliseconds 120
    return [pscustomobject]@{ X = $x; Y = $y }
}

function Click-BraveRelative($win, [double]$Rx, [double]$Ry) {
    $pt = Move-BraveRelative $win $Rx $Ry
    [BraveWin32]::mouse_event([BraveWin32]::MOUSEEVENTF_LEFTDOWN, 0, 0, 0, [UIntPtr]::Zero)
    Start-Sleep -Milliseconds 70
    [BraveWin32]::mouse_event([BraveWin32]::MOUSEEVENTF_LEFTUP, 0, 0, 0, [UIntPtr]::Zero)
    Start-Sleep -Milliseconds 100
    return $pt
}

function Drag-BraveRelative($win, [double]$FromX, [double]$FromY, [double]$ToX, [double]$ToY, [int]$Steps = 12) {
    $r = Get-BraveRect $win
    $w = $r.Right - $r.Left
    $h = $r.Bottom - $r.Top
    $sx = $r.Left + $w * $FromX; $sy = $r.Top + $h * $FromY
    $ex = $r.Left + $w * $ToX;   $ey = $r.Top + $h * $ToY
    [BraveWin32]::SetCursorPos([int]$sx, [int]$sy) | Out-Null
    Start-Sleep -Milliseconds 100
    [BraveWin32]::mouse_event([BraveWin32]::MOUSEEVENTF_LEFTDOWN, 0, 0, 0, [UIntPtr]::Zero)
    for ($i = 1; $i -le $Steps; $i++) {
        $t = $i / [double]$Steps
        [BraveWin32]::SetCursorPos([int]($sx + ($ex - $sx) * $t), [int]($sy + ($ey - $sy) * $t)) | Out-Null
        Start-Sleep -Milliseconds 25
    }
    [BraveWin32]::mouse_event([BraveWin32]::MOUSEEVENTF_LEFTUP, 0, 0, 0, [UIntPtr]::Zero)
    Start-Sleep -Milliseconds 120
}

function Scroll-BraveRelative($win, [double]$Rx, [double]$Ry, [int]$Delta = -240, [int]$Ticks = 3) {
    Move-BraveRelative $win $Rx $Ry | Out-Null
    for ($i = 0; $i -lt $Ticks; $i++) {
        [BraveWin32]::mouse_event([BraveWin32]::MOUSEEVENTF_WHEEL, 0, 0, $Delta, [UIntPtr]::Zero)
        Start-Sleep -Milliseconds 90
    }
}

function Hold-BraveKey([byte]$VkCode, [int]$DurationMs = 700) {
    [BraveWin32]::keybd_event($VkCode, 0, 0, [UIntPtr]::Zero)
    Start-Sleep -Milliseconds $DurationMs
    [BraveWin32]::keybd_event($VkCode, 0, [BraveWin32]::KEYEVENTF_KEYUP, [UIntPtr]::Zero)
    Start-Sleep -Milliseconds 120
}

function Navigate-BraveActiveTab($win, [string]$Url, [int]$WaitMs = 5500) {
    Focus-BraveWindow $win
    [System.Windows.Forms.SendKeys]::SendWait("^l")
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.Clipboard]::SetText($Url)
    [System.Windows.Forms.SendKeys]::SendWait("^v")
    Start-Sleep -Milliseconds 160
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds $WaitMs
}

function Open-BraveTabAndNavigate($win, [string]$Url, [int]$WaitMs = 6000) {
    Focus-BraveWindow $win
    [System.Windows.Forms.SendKeys]::SendWait("^t")
    Start-Sleep -Milliseconds 420
    [System.Windows.Forms.Clipboard]::SetText($Url)
    [System.Windows.Forms.SendKeys]::SendWait("^v")
    Start-Sleep -Milliseconds 200
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds $WaitMs
}

function Capture-BraveDevToolsPanel($win, [string]$OutPath, [ValidateSet('console','network')][string]$Panel = 'console') {
    Focus-BraveWindow $win
    if ($Panel -eq 'console') {
        [System.Windows.Forms.SendKeys]::SendWait("^+j")
    } else {
        [System.Windows.Forms.SendKeys]::SendWait("^+i")
    }
    Start-Sleep -Milliseconds 1200
    $res = Capture-BraveWindow $win $OutPath
    # Close DevTools cleanly so the viewport stays unobstructed
    [System.Windows.Forms.SendKeys]::SendWait("^+i")
    Start-Sleep -Milliseconds 350
    return $res
}

function Crop-ViewportImage([string]$Src, [string]$Dst, [int]$TopCrop = 128) {
    $img = [System.Drawing.Image]::FromFile($Src)
    $h = $img.Height - $TopCrop
    $rect = New-Object System.Drawing.Rectangle(0, $TopCrop, $img.Width, $h)
    $bmp = New-Object System.Drawing.Bitmap($img.Width, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.DrawImage($img, (New-Object System.Drawing.Rectangle(0, 0, $img.Width, $h)), $rect, [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose(); $img.Dispose()
    $dir = Split-Path -Parent $Dst
    if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    $bmp.Save($Dst, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

function New-SideBySideImage([string]$LeftPath, [string]$RightPath, [string]$OutPath, [string]$LeftLabel = "ORIGINAL", [string]$RightLabel = "LOCAL") {
    $l = [System.Drawing.Image]::FromFile($LeftPath)
    $r = [System.Drawing.Image]::FromFile($RightPath)
    $h = [math]::Max($l.Height, $r.Height)
    $lw = [int]($l.Width * ($h / $l.Height))
    $rw = [int]($r.Width * ($h / $r.Height))
    $hdr = 36
    $out = New-Object System.Drawing.Bitmap(($lw + $rw + 6), ($h + $hdr))
    $g = [System.Drawing.Graphics]::FromImage($out)
    $g.Clear([System.Drawing.Color]::FromArgb(14, 20, 48))
    $font = New-Object System.Drawing.Font("Segoe UI", 14, [System.Drawing.FontStyle]::Bold)
    $brush = [System.Drawing.Brushes]::White
    $g.DrawString($LeftLabel, $font, $brush, 12, 7)
    $g.DrawString($RightLabel, $font, $brush, $lw + 18, 7)
    $g.DrawImage($l, 0, $hdr, $lw, $h)
    $g.DrawImage($r, $lw + 6, $hdr, $rw, $h)
    $g.Dispose(); $font.Dispose(); $l.Dispose(); $r.Dispose()
    $dir = Split-Path -Parent $OutPath
    if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    $out.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $out.Dispose()
}

function Save-DiffOverlayImage([string]$LeftPath, [string]$RightPath, [string]$OutPath) {
    $l = New-Object System.Drawing.Bitmap($LeftPath)
    $r = New-Object System.Drawing.Bitmap($RightPath)
    $tw = 640; $th = [int](640 * ([math]::Min($l.Height, $r.Height) / [double][math]::Min($l.Width, $r.Width)))
    $lb = New-Object System.Drawing.Bitmap($l, $tw, $th)
    $rb = New-Object System.Drawing.Bitmap($r, $tw, $th)
    $diff = New-Object System.Drawing.Bitmap($tw, $th)
    $absSum = 0.0; $count = 0
    for ($x = 0; $x -lt $tw; $x += 2) {
        for ($y = 0; $y -lt $th; $y += 2) {
            $pl = $lb.GetPixel($x, $y); $pr = $rb.GetPixel($x, $y)
            $dr = [math]::Abs($pl.R - $pr.R)
            $dg = [math]::Abs($pl.G - $pr.G)
            $db = [math]::Abs($pl.B - $pr.B)
            $absSum += ($dr + $dg + $db) / 3.0; $count++
            $c = [System.Drawing.Color]::FromArgb([math]::Min(255, $dr * 2), [math]::Min(255, $dg * 2), [math]::Min(255, $db * 2))
            $diff.SetPixel($x, $y, $c)
            if ($x + 1 -lt $tw) { $diff.SetPixel($x + 1, $y, $c) }
            if ($y + 1 -lt $th) { $diff.SetPixel($x, $y + 1, $c) }
            if ($x + 1 -lt $tw -and $y + 1 -lt $th) { $diff.SetPixel($x + 1, $y + 1, $c) }
        }
    }
    $dir = Split-Path -Parent $OutPath
    if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    $diff.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $l.Dispose(); $r.Dispose(); $lb.Dispose(); $rb.Dispose(); $diff.Dispose()
    return [math]::Round($absSum / $count, 2)
}
