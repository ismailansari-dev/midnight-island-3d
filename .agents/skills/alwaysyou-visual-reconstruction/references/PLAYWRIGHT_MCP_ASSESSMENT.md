# Playwright MCP Assessment for Existing Brave Session

## Live Environment Check (Verified)
- **Running browser:** `brave.exe` (`PID=24932`, `HWND=3999768`)
- **Command line:** `"C:\Users\ismai\AppData\Local\BraveSoftware\Brave-Browser\Application\brave.exe" --source-shortcut-location=taskbar`
- **Remote debugging flag (`--remote-debugging-port`):** **ABSENT**
- **Listening TCP ports owned by `brave.exe`:** **NONE**
- **`DevToolsActivePort` file:** **NOT PRESENT** (`C:\Users\ismai\AppData\Local\BraveSoftware\Brave-Browser\User Data\DevToolsActivePort` = `False`)
- **Latest `@playwright/mcp` on npm:** `0.0.88` (`bin: playwright-mcp`)

## Can Playwright MCP Control This Existing Brave Window Without Restarting It?

| Mode | Command | Works on Current Running Brave? | Why |
|---|---|---|---|
| **CDP Endpoint** | `npx @playwright/mcp@latest --cdp-endpoint=http://localhost:9222` | **NO (not immediately)** | Current `brave.exe` was started without `--remote-debugging-port` and listens on zero CDP ports. Enabling it requires restarting Brave or manually enabling `chrome://inspect/#remote-debugging` in Brave UI. |
| **Browser Extension** | `npx @playwright/mcp@latest --extension` | **YES (after user installs extension)** | Playwright MCP Bridge extension attaches directly to existing tabs, cookies, and sessions without restarting Brave or launching a second browser. Requires manual user installation of the extension inside Brave. |
| **Default Playwright MCP** | `npx @playwright/mcp@latest` | **DISALLOWED** | Spawns a separate Chromium/isolated profile, violating the existing-Brave-only requirement. |
| **Win32 GUI Automation (Bundled)** | `scripts/Invoke-BrowserWorkflow.ps1` | **YES (WORKS RIGHT NOW)** | Attaches directly to `HWND=3999768` via `EnumWindows` + `PrintWindow(PW_RENDERFULLCONTENT)` + `SetCursorPos`/`mouse_event`/`keybd_event`. Zero restarts, zero extensions, zero CDP port required. |

## Practical Recommendation
1. Use the bundled **Win32 GUI automation scripts** (`scripts/BraveGui.ps1`, `scripts/Invoke-BrowserWorkflow.ps1`) for immediate zero-setup control and rendered WebGL capture inside the existing Brave session.
2. If DOM-level JavaScript evaluation, structured console log streams, and live network request JSON inspection are needed later *without* restarting Brave, the user can install the **Playwright MCP Bridge** browser extension in Brave and enable:
   ```json
   {
     "mcpServers": {
       "playwright": {
         "command": "npx",
         "args": ["@playwright/mcp@latest", "--extension"]
       }
     }
   }
   ```
   *(Never install browser extensions silently or restart the user's Brave process.)*
