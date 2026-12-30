# Win32 GUI Automation Helper for Existing Running Brave Browser Window
# Does NOT launch a second Brave process, Chrome, Chromium, or modify profiles/cookies.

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
    [DllImport("user32.dll")] public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, UIntPtr dwExtraInfo);
    [DllImport("user32.dll")] public static extern IntPtr GetDesktopWindow();
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();

    public const uint MOUSEEVENTF_LEFTDOWN = 0x0002;
    public const uint MOUSEEVENTF_LEFTUP   = 0x0004;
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
        throw "No running brave.exe process found."
    }
    $wins = [BraveWin32]::FindByPids($pids)
    $preferred = $wins | Where-Object { $_.ClassName -eq "Chrome_WidgetWin_1" } | Sort-Object -Property { $_.Width * $_.Height } -Descending | Select-Object -First 1
    if (-not $preferred) { $preferred = $wins | Sort-Object -Property { $_.Width * $_.Height } -Descending | Select-Object -First 1 }
    if (-not $preferred) {
        throw "Running brave.exe processes exist ($($pids.Count)), but no visible desktop window (HWND) was enumerated from this session."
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
    Start-Sleep -Milliseconds 350
}

function Capture-BraveWindow($win, [string]$OutPath) {
    $r = New-Object BraveWin32+RECT
    [BraveWin32]::GetWindowRect($win.Handle, [ref]$r) | Out-Null
    $w = $r.Right - $r.Left
    $h = $r.Bottom - $r.Top
    if ($w -le 10 -or $h -le 10) { throw "Invalid window rect: ${w}x${h}" }

    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $hdc = $g.GetHdc()
    $pwOk = [BraveWin32]::PrintWindow($win.Handle, $hdc, [BraveWin32]::PW_RENDERFULLCONTENT)
    $g.ReleaseHdc($hdc)

    # Check if PrintWindow returned non-black image
    $nonBlack = 0
    for ($sx = 1; $sx -le 5; $sx++) {
        for ($sy = 1; $sy -le 5; $sy++) {
            $px = $bmp.GetPixel([int]($w * $sx / 6), [int]($h * $sy / 6))
            if (($px.R + $px.G + $px.B) -gt 24) { $nonBlack++ }
        }
    }

    if (-not $pwOk -or $nonBlack -lt 2) {
        # Fallback to screen copy of the focused window rect
        $g.CopyFromScreen($r.Left, $r.Top, 0, 0, (New-Object System.Drawing.Size($w, $h)))
    }
    $g.Dispose()
    $dir = Split-Path -Parent $OutPath
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)

    # Sample mean brightness to validate screenshot is not blank/black
    $sum = 0; $cnt = 0
    for ($sx = 1; $sx -le 6; $sx++) {
        for ($sy = 1; $sy -le 6; $sy++) {
            $px = $bmp.GetPixel([int]($w * $sx / 7), [int]($h * $sy / 7))
            $sum += ($px.R + $px.G + $px.B) / 3.0
            $cnt++
        }
    }
    $bmp.Dispose()
    return [pscustomobject]@{ Path = $OutPath; Width = $w; Height = $h; PrintWindow = $pwOk; AvgLuma = [math]::Round($sum / $cnt, 1) }
}

function Click-BraveRelative($win, [double]$Rx, [double]$Ry) {
    $r = New-Object BraveWin32+RECT
    [BraveWin32]::GetWindowRect($win.Handle, [ref]$r) | Out-Null
    $x = [int]($r.Left + ($r.Right - $r.Left) * $Rx)
    $y = [int]($r.Top + ($r.Bottom - $r.Top) * $Ry)
    [BraveWin32]::SetCursorPos($x, $y) | Out-Null
    Start-Sleep -Milliseconds 120
    [BraveWin32]::mouse_event([BraveWin32]::MOUSEEVENTF_LEFTDOWN, 0, 0, 0, [UIntPtr]::Zero)
    Start-Sleep -Milliseconds 60
    [BraveWin32]::mouse_event([BraveWin32]::MOUSEEVENTF_LEFTUP, 0, 0, 0, [UIntPtr]::Zero)
}

function Open-BraveTabAndNavigate($win, [string]$Url, [int]$WaitMs = 6000) {
    Focus-BraveWindow $win
    [System.Windows.Forms.SendKeys]::SendWait("^t")
    Start-Sleep -Milliseconds 450
    [System.Windows.Forms.Clipboard]::SetText($Url)
    [System.Windows.Forms.SendKeys]::SendWait("^v")
    Start-Sleep -Milliseconds 250
    [System.Windows.Forms.SendKeys]::SendWait("{ENTER}")
    Start-Sleep -Milliseconds $WaitMs
}

function New-SideBySideImage([string]$LeftPath, [string]$RightPath, [string]$OutPath, [string]$LeftLabel = "ORIGINAL", [string]$RightLabel = "LOCAL") {
    $l = [System.Drawing.Image]::FromFile($LeftPath)
    $r = [System.Drawing.Image]::FromFile($RightPath)
    $h = [math]::Max($l.Height, $r.Height)
    $lw = [int]($l.Width * ($h / $l.Height))
    $rw = [int]($r.Width * ($h / $r.Height))
    $hdr = 34
    $out = New-Object System.Drawing.Bitmap(($lw + $rw + 6), ($h + $hdr))
    $g = [System.Drawing.Graphics]::FromImage($out)
    $g.Clear([System.Drawing.Color]::FromArgb(14, 20, 48))
    $font = New-Object System.Drawing.Font("Segoe UI", 14, [System.Drawing.FontStyle]::Bold)
    $brush = [System.Drawing.Brushes]::White
    $g.DrawString($LeftLabel, $font, $brush, 12, 6)
    $g.DrawString($RightLabel, $font, $brush, $lw + 18, 6)
    $g.DrawImage($l, 0, $hdr, $lw, $h)
    $g.DrawImage($r, $lw + 6, $hdr, $rw, $h)
    $g.Dispose(); $font.Dispose(); $l.Dispose(); $r.Dispose()
    $out.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $out.Dispose()
}
