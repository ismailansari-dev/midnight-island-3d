import { useWorldStore } from '../store/useWorldStore';
import type { AnimState, AvatarId, FireworkBurst } from '../types';

/**
 * Real WebSocket multiplayer client connecting to local Node server (`server/index.mjs` on port 5195,
 * proxied via Vite `/ws`). Gracefully enters offline solo+companion mode if server isn't reachable.
 */
class MultiplayerClient {
  private ws: WebSocket | null = null;
  private lastSendAt = 0;
  private reconnectTimer: number | null = null;
  private active = false;

  connect(roomId?: string) {
    if (typeof window === 'undefined') return;
    this.active = true;
    const store = useWorldStore.getState();
    const targetRoom = roomId || store.roomId || 'midnight-1';
    if (roomId && roomId !== store.roomId) {
      store.setProfile({ roomId: targetRoom });
    }

    if (this.ws) {
      try { this.ws.close(); } catch { /* noop */ }
      this.ws = null;
    }

    store.setMpStatus('connecting');
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;

    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch {
      store.setMpStatus('offline');
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      const s = useWorldStore.getState();
      s.setMpStatus('connected');
      ws.send(
        JSON.stringify({
          type: 'join',
          roomId: targetRoom,
          id: s.playerId,
          name: s.playerName,
          avatar: s.avatar,
          x: s.playerPos[0],
          y: s.playerPos[1],
          z: s.playerPos[2],
          rotY: s.playerRotY,
        }),
      );
    };

    ws.onmessage = (evt) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(evt.data));
      } catch {
        return;
      }
      const s = useWorldStore.getState();
      switch (msg.type) {
        case 'welcome': {
          const players = Array.isArray(msg.players) ? msg.players : [];
          const others = players.filter((p: { id?: string }) => p.id !== s.playerId);
          s.setRemotePlayers(others);
          break;
        }
        case 'join': {
          const p = msg.player as { id: string; name: string; avatar: AvatarId; x: number; y: number; z: number; rotY: number; anim: AnimState };
          if (p && p.id !== s.playerId) s.upsertRemotePlayer(p);
          break;
        }
        case 'leave': {
          if (typeof msg.id === 'string') s.removeRemotePlayer(msg.id);
          break;
        }
        case 'state': {
          if (typeof msg.id === 'string' && msg.id !== s.playerId) {
            s.patchRemotePlayer(msg.id, {
              x: Number(msg.x),
              y: Number(msg.y),
              z: Number(msg.z),
              rotY: Number(msg.rotY),
              anim: (msg.anim as AnimState) || 'idle',
              speaking: Boolean(msg.speaking),
            });
          }
          break;
        }
        case 'profile': {
          if (typeof msg.id === 'string' && msg.id !== s.playerId) {
            const safeAvatar: AvatarId =
              msg.avatar === 'girl_custom' || msg.avatar === 'maya' ? msg.avatar : 'alex';
            s.patchRemotePlayer(msg.id, {
              name: String(msg.name || 'Guest'),
              avatar: safeAvatar,
            });
          }
          break;
        }
        case 'chat': {
          const senderId = String(msg.id || '');
          const text = String(msg.text || '');
          const isSelf = senderId === s.playerId;
          if (!isSelf) {
            s.patchRemotePlayer(senderId, { bubble: text, bubbleAt: Date.now() });
          }
          s.addMessage({
            id: `${Date.now()}_${Math.random()}`,
            senderId,
            name: String(msg.name || 'Guest'),
            text,
            emoji: msg.emoji ? String(msg.emoji) : undefined,
            at: Number(msg.at || Date.now()),
            isSelf,
          });
          break;
        }
        case 'event': {
          const ev = String(msg.event || '');
          const pl = msg.payload as Record<string, unknown> | null;
          if (ev === 'firework') {
            s.spawnFirework(
              typeof pl?.x === 'number' ? pl.x : undefined,
              typeof pl?.y === 'number' ? pl.y : undefined,
              typeof pl?.z === 'number' ? pl.z : undefined,
              (pl?.shape as FireworkBurst['shape']) || undefined,
            );
          } else if (ev === 'lantern') {
            s.spawnLantern(typeof pl?.x === 'number' ? pl.x : undefined, undefined, typeof pl?.z === 'number' ? pl.z : undefined);
          } else if (ev === 'countdown') {
            s.startCountdown();
          } else if (ev === 'heart_burst' && pl && typeof pl.x === 'number') {
            s.spawnHeartBurst(pl.x, Number(pl.y || 1.5), Number(pl.z || 0), 8);
          }
          break;
        }
        default:
          break;
      }
    };

    ws.onerror = () => {
      if (useWorldStore.getState().mpStatus !== 'connected') {
        useWorldStore.getState().setMpStatus('offline');
      }
    };

    ws.onclose = () => {
      if (this.ws === ws) this.ws = null;
      if (useWorldStore.getState().mpStatus === 'connected') {
        useWorldStore.getState().setMpStatus('disconnected');
      }
      if (this.active && !this.reconnectTimer) {
        this.reconnectTimer = window.setTimeout(() => {
          this.reconnectTimer = null;
          this.connect();
        }, 4500);
      }
    };
  }

  disconnect() {
    this.active = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    useWorldStore.getState().setMpStatus('disconnected');
  }

  sendState(x: number, y: number, z: number, rotY: number, anim: AnimState, speaking = false) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (now - this.lastSendAt < 66) return; // ~15 Hz
    this.lastSendAt = now;
    this.ws.send(JSON.stringify({ type: 'state', x, y, z, rotY, anim, speaking }));
  }

  sendProfile(name: string, avatar: AvatarId) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'profile', name, avatar }));
  }

  sendChat(text: string, emoji?: string) {
    const s = useWorldStore.getState();
    s.setLocalBubble(emoji ? `${emoji} ${text}` : text);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'chat', text, emoji }));
    } else {
      // Offline local echo so chat UI stays genuinely honest & usable solo
      s.addMessage({
        id: `${Date.now()}_${Math.random()}`,
        senderId: s.playerId,
        name: s.playerName,
        text,
        emoji,
        at: Date.now(),
        isSelf: true,
      });
    }
  }

  sendEvent(event: 'firework' | 'lantern' | 'balloon_pop' | 'countdown' | 'skywrite' | 'heart_burst', payload?: Record<string, unknown>) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'event', event, payload: payload ?? null }));
  }
}

export const mpClient = new MultiplayerClient();
