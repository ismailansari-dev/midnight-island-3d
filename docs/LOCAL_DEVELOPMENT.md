# Local Development Guide

## Ports

- **Frontend (Vite Dev Server):** `http://localhost:5194` (chosen free in `5188–5299` range)
- **Multiplayer Backend (WebSocket):** `ws://127.0.0.1:5195` (proxied seamlessly via Vite `/ws`)

## Running Locally

```powershell
Set-Location "C:\Users\ismai\.gemini\antigravity\scratch\midnight-island-3d"
npm install
```

Start the multiplayer WebSocket server:
```powershell
npm run server
```

Start the frontend dev server (separate terminal):
```powershell
npm run dev
```

## Testing Multiplayer Across Tabs

1. Open `http://localhost:5194/?room=midnight-1` in Browser Tab A.
2. Open `http://localhost:5194/?room=midnight-1` in Browser Tab B.
3. Click **Settings** in Tab B to pick the other avatar/name (e.g., `Maya` / Pink Beanie).
4. Walk, jump, dance, launch fireworks, release lanterns, or send chat messages — both tabs synchronize live in real time!

## Quality Check & Production Build

```powershell
npm run typecheck
npm run build
```

## Optional LiveKit Voice Configuration (Future Production)

Remote voice streaming is intentionally left in **standby** locally because no LiveKit server URL/token credentials are present. To enable production voice on AWS/cloud later:
1. Deploy LiveKit Open Source server (`livekit-server`).
2. Add a backend endpoint that mints short-lived LiveKit room tokens (never expose API secrets to the browser).
3. Wire `livekit-client` inside `src/net/voice.ts` using the minted token.
4. Keep recording disabled in LiveKit room settings.
